package tn.esprit.arene.participants.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.arene.participants.client.ChallengeClient;
import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.dto.CandidatureDetail;
import tn.esprit.arene.participants.dto.CandidatureRequest;
import tn.esprit.arene.participants.dto.CandidatureUpdate;
import tn.esprit.arene.participants.entity.Candidature;
import tn.esprit.arene.participants.entity.Equipe;
import tn.esprit.arene.participants.entity.TypeCandidature;
import tn.esprit.arene.participants.entity.Utilisateur;
import tn.esprit.arene.participants.exception.ResourceNotFoundException;
import tn.esprit.arene.participants.repository.CandidatureRepository;
import tn.esprit.arene.participants.repository.EquipeRepository;
import tn.esprit.arene.participants.repository.UtilisateurRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class CandidatureService {

    private final CandidatureRepository candidatureRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final EquipeRepository equipeRepository;
    private final ChallengeClient challengeClient;

    public CandidatureService(CandidatureRepository candidatureRepository,
                              UtilisateurRepository utilisateurRepository,
                              EquipeRepository equipeRepository,
                              ChallengeClient challengeClient) {
        this.candidatureRepository = candidatureRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.equipeRepository = equipeRepository;
        this.challengeClient = challengeClient;
    }

    public Candidature creer(CandidatureRequest req) {
        // R1: participant exists (local) -> 404
        Utilisateur deposant = utilisateurRepository.findById(req.deposantId())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable : " + req.deposantId()));

        // R2: challenge exists (Feign call to MS1) -> 404 via RemoteErrorHandler
        ChallengeDto defi = challengeClient.findById(req.challengeId());

        // R3: challenge open -> 409
        if (!"PUBLISHED".equals(defi.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le défi n'accepte pas de candidatures (statut : " + defi.status() + ")");
        }

        TypeCandidature type = req.type() != null ? req.type() : TypeCandidature.SOLO;
        Equipe equipe = null;
        if (type == TypeCandidature.EQUIPE) {
            if (req.equipeId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "equipeId obligatoire pour une candidature EQUIPE");
            }
            equipe = equipeRepository.findById(req.equipeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Équipe introuvable : " + req.equipeId()));
        }

        // R4: one application per challenge -> 409
        boolean doublon = (equipe == null)
                ? candidatureRepository.existsByChallengeIdAndDeposantIdAndEquipeIsNull(req.challengeId(), deposant.getId())
                : candidatureRepository.existsByChallengeIdAndEquipeId(req.challengeId(), equipe.getId());
        if (doublon) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Candidature déjà déposée pour ce défi");
        }

        // R5: date not in the future -> 400
        if (req.dateCandidature() != null) verifierDate(req.dateCandidature());

        Candidature c = new Candidature();
        c.setChallengeId(req.challengeId());
        c.setType(type);
        c.setDeposant(deposant);
        c.setEquipe(equipe);
        c.setMotivation(req.motivation());
        c.setDateCandidature(req.dateCandidature());   // null -> set by @PrePersist
        return candidatureRepository.save(c);
    }

    @Transactional(readOnly = true)
    public List<Candidature> lister(UUID challengeId, UUID deposantId) {
        List<Candidature> base = challengeId != null ? candidatureRepository.findByChallengeId(challengeId)
                : deposantId != null ? candidatureRepository.findByDeposantId(deposantId)
                : candidatureRepository.findAll();
        if (challengeId != null && deposantId != null) {
            base = base.stream().filter(c -> c.getDeposant().getId().equals(deposantId)).toList();
        }
        return base;
    }

    @Transactional(readOnly = true)
    public CandidatureDetail detail(UUID id) {
        Candidature c = trouver(id);
        return new CandidatureDetail(c, challengeClient.findById(c.getChallengeId()));   // Feign call
    }

    public Candidature modifier(UUID id, CandidatureUpdate req) {
        Candidature c = trouver(id);
        if (req.motivation() != null) c.setMotivation(req.motivation());
        if (req.dateCandidature() != null) {
            verifierDate(req.dateCandidature());
            c.setDateCandidature(req.dateCandidature());
        }
        return c;   // dirty checking
    }

    public void supprimer(UUID id) {
        candidatureRepository.delete(trouver(id));
    }

    private Candidature trouver(UUID id) {
        return candidatureRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable : " + id));
    }

    private void verifierDate(LocalDateTime d) {
        if (d.isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La date ne peut pas être dans le futur");
        }
    }
}