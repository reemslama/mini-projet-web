package tn.arene.ms4evaluation.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tn.arene.ms4evaluation.entities.*;
import tn.arene.ms4evaluation.repositories.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Configuration
public class DataSeeder {

    private static final UUID CHALLENGE_1 = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID CHALLENGE_2 = UUID.fromString("11111111-1111-1111-1111-222222222222");

    private static final UUID AMIRA   = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID YOUSSEF = UUID.fromString("22222222-2222-2222-2222-333333333333");
    private static final UUID LINA    = UUID.fromString("22222222-2222-2222-2222-444444444444");
    private static final UUID KARIM   = UUID.fromString("22222222-2222-2222-2222-555555555555");
    private static final UUID SARAH   = UUID.fromString("22222222-2222-2222-2222-666666666666");

    private static final UUID SUB_1 = UUID.fromString("33333333-3333-3333-3333-333333333301");
    private static final UUID SUB_2 = UUID.fromString("33333333-3333-3333-3333-333333333302");
    private static final UUID SUB_3 = UUID.fromString("33333333-3333-3333-3333-333333333303");
    private static final UUID SUB_4 = UUID.fromString("33333333-3333-3333-3333-333333333304");
    private static final UUID SUB_5 = UUID.fromString("33333333-3333-3333-3333-333333333305");
    private static final UUID SUB_6 = UUID.fromString("33333333-3333-3333-3333-333333333306");

    @Bean
    CommandLineRunner seedEvaluationData(ExpertRepository expertRepo,
                                         RubricRepository rubricRepo,
                                         JuryRepository juryRepo,
                                         EvaluationTaskRepository taskRepo,
                                         EvaluationRepository evaluationRepo,
                                         WinnerRepository winnerRepo) {
        return args -> {
            if (expertRepo.count() > 0) return;

            Expert rim = expertRepo.save(Expert.builder()
                    .keycloakId("test")
                    .displayName("Rim Slama")
                    .domains(Set.of("Backend", "Architecture", "Java"))
                    .build());

            Expert ali = expertRepo.save(Expert.builder()
                    .keycloakId("demo")
                    .displayName("Ali Ben Youssef")
                    .domains(Set.of("DevOps", "Cloud", "Security"))
                    .build());

            Expert nada = expertRepo.save(Expert.builder()
                    .keycloakId("expert")
                    .displayName("Nada Triki")
                    .domains(Set.of("Frontend", "UX", "Product"))
                    .build());

            Rubric rubric1 = Rubric.builder()
                    .challengeId(CHALLENGE_1)
                    .name("Grille Tournoi E-Sport")
                    .build();
            rubric1.setCriteria(List.of(
                    RubricCriterion.builder().label("Fonctionnalités API").weight(35).maxScore(20).rubric(rubric1).build(),
                    RubricCriterion.builder().label("Qualité du code & tests").weight(30).maxScore(20).rubric(rubric1).build(),
                    RubricCriterion.builder().label("Documentation OpenAPI").weight(15).maxScore(20).rubric(rubric1).build(),
                    RubricCriterion.builder().label("Déploiement Docker").weight(20).maxScore(20).rubric(rubric1).build()
            ));
            rubric1 = rubricRepo.save(rubric1);

            Rubric rubric2 = Rubric.builder()
                    .challengeId(CHALLENGE_2)
                    .name("Grille Facturation SaaS")
                    .build();
            rubric2.setCriteria(List.of(
                    RubricCriterion.builder().label("Exactitude des calculs").weight(40).maxScore(20).rubric(rubric2).build(),
                    RubricCriterion.builder().label("Idempotence & robustesse").weight(30).maxScore(20).rubric(rubric2).build(),
                    RubricCriterion.builder().label("Qualité PDF / UX").weight(30).maxScore(20).rubric(rubric2).build()
            ));
            rubric2 = rubricRepo.save(rubric2);

            juryRepo.save(Jury.builder().challengeId(CHALLENGE_1).experts(Set.of(rim, ali)).build());
            juryRepo.save(Jury.builder().challengeId(CHALLENGE_2).experts(Set.of(rim, nada)).build());

            taskRepo.saveAll(List.of(
                    EvaluationTask.builder().submissionId(SUB_1).challengeId(CHALLENGE_1).applicantId(AMIRA).rubricId(rubric1.getId()).status("EVALUATED").receivedAt(LocalDateTime.now().minusDays(9)).build(),
                    EvaluationTask.builder().submissionId(SUB_2).challengeId(CHALLENGE_1).applicantId(YOUSSEF).rubricId(rubric1.getId()).status("PENDING").receivedAt(LocalDateTime.now().minusDays(2)).build(),
                    EvaluationTask.builder().submissionId(SUB_3).challengeId(CHALLENGE_1).applicantId(LINA).rubricId(rubric1.getId()).status("PENDING").receivedAt(LocalDateTime.now().minusHours(20)).build(),
                    EvaluationTask.builder().submissionId(SUB_4).challengeId(CHALLENGE_2).applicantId(AMIRA).rubricId(rubric2.getId()).status("EVALUATED").receivedAt(LocalDateTime.now().minusDays(7)).build(),
                    EvaluationTask.builder().submissionId(SUB_5).challengeId(CHALLENGE_2).applicantId(KARIM).rubricId(rubric2.getId()).status("PENDING").receivedAt(LocalDateTime.now().minusHours(10)).build(),
                    EvaluationTask.builder().submissionId(SUB_6).challengeId(CHALLENGE_1).applicantId(SARAH).rubricId(rubric1.getId()).status("REJECTED").receivedAt(LocalDateTime.now().minusDays(19)).build()
            ));

            Evaluation eval1 = Evaluation.builder()
                    .submissionId(SUB_1)
                    .expert(rim)
                    .rubric(rubric1)
                    .comment("Très bonne couverture fonctionnelle, API claire et tests solides. Dockerfile propre.")
                    .weightedScore(87.0)
                    .evaluatedAt(LocalDateTime.now().minusDays(6))
                    .build();
            eval1.setScores(List.of(
                    Score.builder().criterionLabel("Fonctionnalités API").score(18).evaluation(eval1).build(),
                    Score.builder().criterionLabel("Qualité du code & tests").score(17).evaluation(eval1).build(),
                    Score.builder().criterionLabel("Documentation OpenAPI").score(16).evaluation(eval1).build(),
                    Score.builder().criterionLabel("Déploiement Docker").score(18).evaluation(eval1).build()
            ));
            evaluationRepo.save(eval1);

            Evaluation eval2 = Evaluation.builder()
                    .submissionId(SUB_4)
                    .expert(rim)
                    .rubric(rubric2)
                    .comment("Calculs fiables et bons cas limites. Le PDF est propre mais la gestion TVA pourrait être plus flexible.")
                    .weightedScore(80.5)
                    .evaluatedAt(LocalDateTime.now().minusDays(4))
                    .build();
            eval2.setScores(List.of(
                    Score.builder().criterionLabel("Exactitude des calculs").score(17).evaluation(eval2).build(),
                    Score.builder().criterionLabel("Idempotence & robustesse").score(16).evaluation(eval2).build(),
                    Score.builder().criterionLabel("Qualité PDF / UX").score(15).evaluation(eval2).build()
            ));
            evaluationRepo.save(eval2);

            winnerRepo.saveAll(List.of(
                    Winner.builder().challengeId(CHALLENGE_1).submissionId(SUB_1).applicantId(AMIRA).rank(1).score(87.0).prizeAmount(new BigDecimal("1500.00")).build(),
                    Winner.builder().challengeId(CHALLENGE_2).submissionId(SUB_4).applicantId(AMIRA).rank(1).score(80.5).prizeAmount(new BigDecimal("2000.00")).build()
            ));
        };
    }
}
