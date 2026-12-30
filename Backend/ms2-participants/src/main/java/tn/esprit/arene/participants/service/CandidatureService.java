package tn.esprit.arene.participants.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.arene.participants.client.ChallengeClient;
import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.dto.CandidatureCreateRequest;
import tn.esprit.arene.participants.dto.CandidatureEnrichedResponse;
import tn.esprit.arene.participants.dto.CandidatureResponse;
import tn.esprit.arene.participants.dto.CandidatureUpdateRequest;
import tn.esprit.arene.participants.entity.Candidature;
import tn.esprit.arene.participants.entity.Equipe;
import tn.esprit.arene.participants.entity.TypeCandidature;
import tn.esprit.arene.participants.entity.Utilisateur;
import tn.esprit.arene.participants.exception.BadRequestException;
import tn.esprit.arene.participants.exception.BusinessException;
import tn.esprit.arene.participants.exception.ResourceNotFoundException;
import tn.esprit.arene.participants.messaging.ParticipantEventProducer;
import tn.esprit.arene.participants.repository.CandidatureRepository;
import tn.esprit.arene.participants.repository.EquipeRepository;
import tn.esprit.arene.participants.repository.UtilisateurRepository;
import tn.esprit.arene.participants.service.ChallengeEnrichmentService.ChallengeEnrichmentResult;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Service métier des candidatures : applique les 5 règles de validation
 * synchrones en s'appuyant sur MS1 Challenges via OpenFeign.
 */
@Service
@Transactional
public class CandidatureService {

    private final CandidatureRepository candidatureRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final EquipeRepository equipeRepository;
    private final ChallengeClient challengeClient;
    private final ChallengeEnrichmentService challengeEnrichmentService;
    private final ParticipantEventProducer eventProducer;

    public CandidatureService(CandidatureRepository candidatureRepository,
                              UtilisateurRepository utilisateurRepository,
                              EquipeRepository equipeRepository,
                              ChallengeClient challengeClient,
                              ChallengeEnrichmentService challengeEnrichmentService,
                              ParticipantEventProducer eventProducer) {
        this.candidatureRepository = candidatureRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.equipeRepository = equipeRepository;
        this.challengeClient = challengeClient;
        this.challengeEnrichmentService = challengeEnrichmentService;
        this.eventProducer = eventProducer;
    }

    @Transactional(readOnly = true)
    public ChallengeDto consulterChallengeDistant(UUID challengeId) {
        return challengeClient.findById(challengeId);
    }

    @Transactional(readOnly = true)
    public List<CandidatureResponse> lister(UUID challengeId, UUID deposantId, UUID equipeId) {
        List<Candidature> candidatures;
        if (challengeId != null) {
            candidatures = candidatureRepository.findByChallengeId(challengeId).stream()
                    .filter(c -> deposantId == null || (c.getDeposant() != null && deposantId.equals(c.getDeposant().getId())))
                    .filter(c -> equipeId == null || (c.getEquipe() != null && equipeId.equals(c.getEquipe().getId())))
                    .toList();
        } else if (deposantId != null) {
            candidatures = candidatureRepository.findByDeposantId(deposantId);
        } else if (equipeId != null) {
            candidatures = candidatureRepository.findByEquipeId(equipeId);
        } else {
            candidatures = candidatureRepository.findAll();
        }
        return candidatures.stream().map(CandidatureResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CandidatureEnrichedResponse trouverEnrichie(UUID id) {
        Candidature candidature = requireEntity(id);
        ChallengeEnrichmentResult enrichment = challengeEnrichmentService.fetchChallengeForDetails(candidature.getChallengeId());
        return CandidatureEnrichedResponse.of(candidature, enrichment.challenge(), enrichment.statusNote());
    }

    public CandidatureResponse creer(CandidatureCreateRequest request) {
        if (request.challengeId() == null) {
            throw new BadRequestException("L'identifiant du défi (challengeId) est obligatoire.");
        }

        // Règle 5 : applicationDate ne peut pas être dans le futur (400 Bad Request)
        validateApplicationDate(request.applicationDate());

        // Règle 1 : le candidat (utilisateur et éventuellement équipe) doit exister (404 Not Found)
        Utilisateur deposant = utilisateurRepository.findById(request.deposantId())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable : " + request.deposantId()));

        Equipe equipe = resolveAndValidateEquipe(request, deposant);

        // Règle 2 : le défi doit exister dans MS1 (appel OpenFeign ChallengeClient, sinon 404 / 502 / 503)
        ChallengeDto challenge = challengeClient.findById(request.challengeId());

        // Règle 3 : le défi doit être ouvert (status = PUBLISHED/IN_PROGRESS et deadline non dépassée), sinon 409
        if (!challenge.isOpenForApplication()) {
            throw new BusinessException("Le défi " + request.challengeId()
                    + " n'est pas ouvert aux candidatures (statut=" + challenge.status() + ").");
        }

        // Règle 4 : unicité — pas de double candidature pour le même défi (409 Conflict)
        ensureNoDuplicateApplication(request.challengeId(), request.type(), deposant.getId(), equipe);

        Candidature candidature = new Candidature();
        candidature.setChallengeId(request.challengeId());
        candidature.setType(request.type());
        candidature.setDeposant(deposant);
        candidature.setEquipe(equipe);
        candidature.setMotivation(request.motivation().trim());
        candidature.setDateCandidature(request.applicationDate() != null
                ? request.applicationDate().atStartOfDay()
                : LocalDateTime.now());

        Candidature saved = candidatureRepository.save(candidature);
        eventProducer.publishApplicationRegistered(saved);
        return CandidatureResponse.from(saved);
    }

    public CandidatureResponse modifier(UUID id, CandidatureUpdateRequest request) {
        Candidature candidature = requireEntity(id);
        if (request.applicationDate() != null) {
            validateApplicationDate(request.applicationDate());
            candidature.setDateCandidature(request.applicationDate().atStartOfDay());
        }
        if (request.motivation() != null) {
            if (request.motivation().isBlank()) {
                throw new BadRequestException("La motivation ne peut pas être vide.");
            }
            candidature.setMotivation(request.motivation().trim());
        }
        if (request.statut() != null) {
            candidature.setStatut(request.statut());
        }
        return CandidatureResponse.from(candidatureRepository.save(candidature));
    }

    public void supprimer(UUID id) {
        Candidature candidature = requireEntity(id);
        candidatureRepository.delete(candidature);
    }

    private Candidature requireEntity(UUID id) {
        return candidatureRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable : " + id));
    }

    private void validateApplicationDate(LocalDate applicationDate) {
        if (applicationDate != null && applicationDate.isAfter(LocalDate.now())) {
            throw new BadRequestException("La date de candidature ne peut pas être dans le futur : " + applicationDate);
        }
    }

    private Equipe resolveAndValidateEquipe(CandidatureCreateRequest request, Utilisateur deposant) {
        if (request.type() == TypeCandidature.SOLO) {
            return null;
        }
        if (request.equipeId() == null) {
            throw new BadRequestException("L'identifiant d'équipe (equipeId) est obligatoire pour une candidature EQUIPE.");
        }
        Equipe equipe = equipeRepository.findById(request.equipeId())
                .orElseThrow(() -> new ResourceNotFoundException("Équipe introuvable : " + request.equipeId()));
        if (!equipe.contient(deposant.getId())) {
            throw new BusinessException("L'utilisateur " + deposant.getId() + " n'est pas membre de l'équipe " + equipe.getId());
        }
        return equipe;
    }

    private void ensureNoDuplicateApplication(UUID challengeId, TypeCandidature type, UUID deposantId, Equipe equipe) {
        if (type == TypeCandidature.SOLO
                && candidatureRepository.existsByChallengeIdAndDeposantIdAndEquipeIsNull(challengeId, deposantId)) {
            throw new BusinessException("Cet utilisateur a déjà postulé en SOLO au défi " + challengeId);
        }
        if (type == TypeCandidature.EQUIPE && equipe != null
                && candidatureRepository.existsByChallengeIdAndEquipeId(challengeId, equipe.getId())) {
            throw new BusinessException("Cette équipe a déjà postulé au défi " + challengeId);
        }
    }
}
