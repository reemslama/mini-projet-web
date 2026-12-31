package tn.esprit.arene.participants.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.arene.participants.client.ChallengeClient;
import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.config.AsyncToken;
import tn.esprit.arene.participants.config.RabbitConfig;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import tn.esprit.arene.participants.entity.Candidature;
import tn.esprit.arene.participants.entity.Notification;
import tn.esprit.arene.participants.entity.StatutCandidature;
import tn.esprit.arene.participants.entity.StatutCompte;
import tn.esprit.arene.participants.entity.Utilisateur;
import tn.esprit.arene.participants.events.Events;
import tn.esprit.arene.participants.repository.CandidatureRepository;
import tn.esprit.arene.participants.repository.NotificationRepository;
import tn.esprit.arene.participants.repository.UtilisateurRepository;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Consommateurs RabbitMQ de MS2 (fonctionnalités asynchrones A2 et A3).
 * Les deux handlers sont idempotents : un message livré deux fois ne crée ni doublon ni effet de bord.
 */
@Service
@Transactional
public class ParticipationEventHandler {

    private static final Logger log = LoggerFactory.getLogger(ParticipationEventHandler.class);

    public static final String T_MATCHING = "MATCHING_CHALLENGE";
    public static final String T_WINNER = "WINNER";
    public static final String T_NOT_SELECTED = "NOT_SELECTED";

    private final ChallengeClient challengeClient;
    private final UtilisateurRepository utilisateurRepository;
    private final CandidatureRepository candidatureRepository;
    private final NotificationRepository notificationRepository;

    public ParticipationEventHandler(ChallengeClient challengeClient,
                                     UtilisateurRepository utilisateurRepository,
                                     CandidatureRepository candidatureRepository,
                                     NotificationRepository notificationRepository) {
        this.challengeClient = challengeClient;
        this.utilisateurRepository = utilisateurRepository;
        this.candidatureRepository = candidatureRepository;
        this.notificationRepository = notificationRepository;
    }

    // ---------- A2 : challenge.published -> notify available, active participants whose skills match
    @RabbitListener(queues = RabbitConfig.Q_CHALLENGE_PUBLISHED)
    public void onChallengePublished(@Payload Events.ChallengePublished ev,
                                     @Header(name = "Authorization", required = false) String authorization) {
        if (ev.challengeId() == null) {
            log.warn("challenge.published ignoré : challengeId absent");
            return;
        }
        // The event only carries the id: MS1 is the source of truth, so we ask it (sync call in an async handler).
        ChallengeDto c;
        try {
            AsyncToken.set(authorization);
            c = challengeClient.findById(ev.challengeId());
        } finally {
            AsyncToken.clear();
        }
        if (!"PUBLISHED".equals(c.status())) {
            log.info("challenge.published {} ignoré : statut actuel {}", c.id(), c.status());
            return;
        }
        int created = 0;
        for (Utilisateur u : utilisateurRepository.findByDisponibleTrue()) {
            if (u.getStatut() == StatutCompte.SUSPENDU) continue;
            List<String> common = SkillMatcher.common(u.getCompetences(), c.tags());
            if (common.isEmpty()) continue;
            if (notifier(u.getId(), c.id(), T_MATCHING,
                    "Nouveau défi « " + c.title() + " » qui correspond à vos compétences : "
                            + String.join(", ", common))) {
                created++;
            }
        }
        log.info("challenge.published {} : {} notification(s) créée(s)", c.id(), created);
    }

    // ---------- A3 : winners.declared -> winners become GAGNANTE, everybody gets a notification
    @RabbitListener(queues = RabbitConfig.Q_WINNERS_DECLARED)
    public void onWinnersDeclared(Events.WinnersDeclared ev) {
        if (ev.challengeId() == null) {
            log.warn("winners.declared ignoré : challengeId absent");
            return;
        }
        // applicantId (developer id or team id) -> rank
        Map<UUID, Integer> ranks = new HashMap<>();
        if (ev.winners() != null) {
            ev.winners().forEach(w -> {
                if (w.applicantId() != null) ranks.put(w.applicantId(), w.rank());
            });
        }

        int gagnantes = 0;
        int nonRetenues = 0;
        for (Candidature c : candidatureRepository.findByChallengeId(ev.challengeId())) {
            boolean equipe = c.getEquipe() != null;
            UUID applicantId = equipe ? c.getEquipe().getId() : c.getDeposant().getId();
            String nomCandidat = equipe ? "Votre équipe « " + c.getEquipe().getNom() + " »" : "Vous";
            Integer rank = ranks.get(applicantId);
            Map<UUID, Utilisateur> destinataires = destinataires(c);

            if (rank != null) {
                if (c.getStatut() != StatutCandidature.GAGNANTE) {
                    c.setStatut(StatutCandidature.GAGNANTE);
                    candidatureRepository.save(c);
                }
                gagnantes++;
                destinataires.keySet().forEach(userId -> notifier(userId, ev.challengeId(), T_WINNER,
                        "Félicitations ! " + nomCandidat + (equipe ? " est classée" : " êtes classé(e)")
                                + " n°" + rank + " du défi."));
            } else if (c.getStatut() != StatutCandidature.REJETEE) {
                // A candidature already rejected during verification keeps its status and is not notified again.
                nonRetenues++;
                destinataires.keySet().forEach(userId -> notifier(userId, ev.challengeId(), T_NOT_SELECTED,
                        "Le défi est clôturé : la candidature de " + (equipe ? "votre équipe" : "votre compte")
                                + " n'a pas été retenue."));
            }
        }
        log.info("winners.declared {} traité : {} gagnante(s), {} non retenue(s)",
                ev.challengeId(), gagnantes, nonRetenues);
    }

    /** Solo : le déposant. Équipe : tous les membres de l'équipe (et le déposant, par sécurité). */
    private Map<UUID, Utilisateur> destinataires(Candidature c) {
        Map<UUID, Utilisateur> result = new LinkedHashMap<>();
        result.put(c.getDeposant().getId(), c.getDeposant());
        if (c.getEquipe() != null) {
            c.getEquipe().getMembres().forEach(m -> result.put(m.getUtilisateur().getId(), m.getUtilisateur()));
        }
        return result;
    }

    /** @return true si une notification a été créée (false si elle existait déjà : idempotence). */
    private boolean notifier(UUID userId, UUID challengeId, String type, String message) {
        if (notificationRepository.existsByUserIdAndChallengeIdAndType(userId, challengeId, type)) {
            return false;
        }
        notificationRepository.save(Notification.of(userId, challengeId, type, message));
        return true;
    }
}
