package tn.esprit.arene.participants.service;

import feign.FeignException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.arene.participants.client.ChallengeClient;
import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.client.ReputationClient;
import tn.esprit.arene.participants.dto.InsightDtos.*;
import tn.esprit.arene.participants.entity.Candidature;
import tn.esprit.arene.participants.entity.Utilisateur;
import tn.esprit.arene.participants.repository.CandidatureRepository;
import tn.esprit.arene.participants.repository.UtilisateurRepository;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)   // the team members of an application are loaded lazily
public class ParticipantInsightService {

    private final UtilisateurService utilisateurService;
    private final UtilisateurRepository utilisateurRepository;
    private final CandidatureRepository candidatureRepository;
    private final ChallengeClient challengeClient;
    private final ReputationClient reputationClient;

    public ParticipantInsightService(UtilisateurService utilisateurService,
                                     UtilisateurRepository utilisateurRepository,
                                     CandidatureRepository candidatureRepository,
                                     ChallengeClient challengeClient,
                                     ReputationClient reputationClient) {
        this.utilisateurService = utilisateurService;
        this.utilisateurRepository = utilisateurRepository;
        this.candidatureRepository = candidatureRepository;
        this.challengeClient = challengeClient;
        this.reputationClient = reputationClient;
    }

    // ---------- S2 : 1 microservice (MS1)
    public List<RecommendedChallenge> recommendedChallenges(UUID userId) {
        Utilisateur u = utilisateurService.trouver(userId);
        Set<UUID> alreadyApplied = candidatureRepository.findByDeposantId(userId).stream()
                .map(Candidature::getChallengeId).collect(Collectors.toSet());
        List<RecommendedChallenge> result = new ArrayList<>();
        int page = 0;
        ChallengeClient.PageDto<ChallengeDto> p;
        do {
            p = challengeClient.search("PUBLISHED", page, 50);
            for (ChallengeDto c : p.content()) {
                if (alreadyApplied.contains(c.id())) continue;
                if (c.deadline() != null && c.deadline().isBefore(LocalDateTime.now())) continue;
                List<String> common = SkillMatcher.common(u.getCompetences(), c.tags());
                if (!common.isEmpty()) {
                    result.add(new RecommendedChallenge(c.id(), c.title(), c.deadline(), common.size(), common));
                }
            }
            page++;
        } while (page < p.totalPages() && page < 5);
        result.sort(Comparator.comparingInt(RecommendedChallenge::matchScore).reversed()
                .thenComparing(RecommendedChallenge::deadline, Comparator.nullsLast(Comparator.naturalOrder())));
        return result;
    }

    // ---------- S3 : MS1 + MS6 (degrades gracefully)
    public Dashboard dashboard(UUID userId) {
        Utilisateur u = utilisateurService.trouver(userId);
        List<String> warnings = new ArrayList<>();
        List<Candidature> candidatures = candidatureRepository.findByDeposantId(userId);

        List<ApplicationView> views = new ArrayList<>();
        for (Candidature c : candidatures) {
            try {
                ChallengeDto ch = challengeClient.findById(c.getChallengeId());
                views.add(new ApplicationView(c.getId(), c.getChallengeId(), ch.title(), ch.status(),
                        ch.deadline(), String.valueOf(c.getStatut())));
            } catch (FeignException e) {
                warnings.add("Défi " + c.getChallengeId() + " indisponible (MS1)");
                views.add(new ApplicationView(c.getId(), c.getChallengeId(), null, "UNKNOWN",
                        null, String.valueOf(c.getStatut())));
            }
        }

        ReputationClient.Reputation rep = null;
        List<ReputationClient.Badge> badges = List.of();
        try {
            rep = reputationClient.reputation(userId);
            badges = reputationClient.badges(userId);
        } catch (FeignException.NotFound e) {
            warnings.add("Pas encore de profil de réputation (MS6)");
        } catch (FeignException e) {
            warnings.add("Service réputation indisponible (MS6)");
        }

        Map<String, Long> byStatus = candidatures.stream().collect(
                Collectors.groupingBy(c -> String.valueOf(c.getStatut()), TreeMap::new, Collectors.counting()));
        LocalDateTime next = views.stream()
                .filter(v -> v.deadline() != null && v.deadline().isAfter(LocalDateTime.now()))
                .filter(v -> "PUBLISHED".equals(v.challengeStatus()) || "IN_PROGRESS".equals(v.challengeStatus()))
                .map(ApplicationView::deadline).min(Comparator.naturalOrder()).orElse(null);

        return new Dashboard(userId, u.getPrenom() + " " + u.getNom(), byStatus, views, next, rep, badges, warnings);
    }

    // ---------- S4 : MS1 + MS6
    public TeammateSuggestions teammateSuggestions(UUID userId, UUID challengeId) {
        Utilisateur me = utilisateurService.trouver(userId);
        ChallengeDto ch = challengeClient.findById(challengeId);
        List<String> tags = ch.tags() == null ? List.of() : ch.tags();
        List<String> covered = SkillMatcher.common(me.getCompetences(), tags);
        List<String> missing = tags.stream().filter(t -> !covered.contains(t)).toList();
        List<String> warnings = new ArrayList<>();

        // Nobody who is already engaged on this challenge (applicant or member of an applying team) can be proposed.
        Set<UUID> engages = new HashSet<>();
        engages.add(userId);
        for (Candidature c : candidatureRepository.findByChallengeId(challengeId)) {
            engages.add(c.getDeposant().getId());
            if (c.getEquipe() != null) {
                c.getEquipe().getMembres().forEach(m -> engages.add(m.getUtilisateur().getId()));
            }
        }
        List<Utilisateur> pool = utilisateurRepository.findByDisponibleTrue().stream()
                .filter(x -> !engages.contains(x.getId())).toList();

        Map<String, List<Suggestion>> bySkill = new LinkedHashMap<>();
        for (String skill : missing) {
            Map<UUID, Integer> scores = new HashMap<>();
            try {
                for (ReputationClient.Ranking r : reputationClient.rankings(skill, 0, 100)) {
                    if (r.developerId() != null && r.score() != null) scores.put(r.developerId(), r.score());
                }
            } catch (FeignException e) {
                warnings.add("Classement MS6 indisponible pour « " + skill + " » : score 0 par défaut");
            }
            List<Suggestion> list = pool.stream()
                    .filter(x -> !SkillMatcher.common(x.getCompetences(), List.of(skill)).isEmpty())
                    .map(x -> new Suggestion(x.getId(), x.getPseudo(), scores.getOrDefault(x.getId(), 0)))
                    .sorted(Comparator.comparingInt(Suggestion::reputationScore).reversed())
                    .limit(3).toList();
            bySkill.put(skill, list);
        }
        return new TeammateSuggestions(userId, challengeId, ch.title(), covered, missing, bySkill, warnings);
    }
}