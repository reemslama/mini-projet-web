package tn.arene.ms1challenges.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import tn.arene.ms1challenges.entities.*;
import tn.arene.ms1challenges.repositories.ChallengeRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Configuration
@Order(0)
public class DataSeeder {

    public static final UUID CHALLENGE_1 = UUID.fromString("11111111-1111-1111-1111-111111111111");
    public static final UUID CHALLENGE_2 = UUID.fromString("11111111-1111-1111-1111-222222222222");
    public static final UUID CHALLENGE_3 = UUID.fromString("11111111-1111-1111-1111-333333333333");
    public static final UUID ENTERPRISE_1 = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");

    @Bean
    @Order(0)
    CommandLineRunner seedChallenges(ChallengeRepository repo) {
        return args -> {
            if (repo.count() > 0) return;

            Challenge api = Challenge.builder()
                    .id(CHALLENGE_1)
                    .title("API de Gestion de Tournois E-Sport")
                    .description("Construire une API REST robuste pour gérer des tournois e-sport : inscriptions, brackets, matchs, scores en temps réel et classement. "
                            + "Le projet doit exposer une documentation OpenAPI, des tests automatisés et un déploiement Docker reproductible.")
                    .enterpriseId(ENTERPRISE_1)
                    .deadline(LocalDateTime.now().plusDays(30))
                    .tags(List.of("Java", "Spring Boot", "REST", "Docker"))
                    .status(ChallengeStatus.PUBLISHED)
                    .createdAt(LocalDateTime.now().minusDays(15))
                    .publishedAt(LocalDateTime.now().minusDays(14))
                    .acceptanceCriteria(List.of(
                            AcceptanceCriterion.builder().id("c1-1").description("Endpoints CRUD tournois/équipes/matchs fonctionnels").weight(0.35).testCommand("mvn test -Dtest=TournamentApiTest").build(),
                            AcceptanceCriterion.builder().id("c1-2").description("Documentation OpenAPI complète et cohérente").weight(0.20).testCommand(null).build(),
                            AcceptanceCriterion.builder().id("c1-3").description("Tests d'intégration passent (>= 80% des cas)").weight(0.30).testCommand("mvn verify").build(),
                            AcceptanceCriterion.builder().id("c1-4").description("Dockerfile + docker-compose démarrent sans erreur").weight(0.15).testCommand("docker compose up --build -d").build()
                    ))
                    .prizes(List.of(
                            Prize.builder().rank(1).amount(1500.0).currency("EUR").build(),
                            Prize.builder().rank(2).amount(700.0).currency("EUR").build(),
                            Prize.builder().rank(3).amount(300.0).currency("EUR").build()
                    ))
                    .build();

            Challenge billing = Challenge.builder()
                    .id(CHALLENGE_2)
                    .title("Moteur de Facturation SaaS")
                    .description("Concevoir un service de facturation multi-tenant : plans, abonnements, factures PDF, webhooks de paiement et gestion des taxes. "
                            + "L'accent est mis sur la fiabilité des calculs et l'idempotence des opérations.")
                    .enterpriseId(ENTERPRISE_1)
                    .deadline(LocalDateTime.now().plusDays(45))
                    .tags(List.of("Java", "PostgreSQL", "Stripe", "PDF"))
                    .status(ChallengeStatus.IN_PROGRESS)
                    .createdAt(LocalDateTime.now().minusDays(20))
                    .publishedAt(LocalDateTime.now().minusDays(18))
                    .acceptanceCriteria(List.of(
                            AcceptanceCriterion.builder().id("c2-1").description("Calcul de facture correct (HT/TVA/TTC, remises)").weight(0.40).testCommand("mvn test -Dtest=Billing*Test").build(),
                            AcceptanceCriterion.builder().id("c2-2").description("Idempotence des appels de paiement").weight(0.30).testCommand(null).build(),
                            AcceptanceCriterion.builder().id("c2-3").description("Export PDF lisible et conforme").weight(0.30).testCommand(null).build()
                    ))
                    .prizes(List.of(
                            Prize.builder().rank(1).amount(2000.0).currency("EUR").build(),
                            Prize.builder().rank(2).amount(1000.0).currency("EUR").build()
                    ))
                    .build();

            Challenge ai = Challenge.builder()
                    .id(CHALLENGE_3)
                    .title("Assistant de Revue de Code")
                    .description("Créer un service qui analyse une pull request et produit un résumé structuré : risques, points positifs, suggestions de tests. "
                            + "Le défi évalue la qualité des heuristiques et la clarté des rapports.")
                    .enterpriseId(ENTERPRISE_1)
                    .deadline(LocalDateTime.now().plusDays(60))
                    .tags(List.of("Python", "NLP", "DevTools"))
                    .status(ChallengeStatus.DRAFT)
                    .createdAt(LocalDateTime.now().minusDays(2))
                    .acceptanceCriteria(List.of(
                            AcceptanceCriterion.builder().id("c3-1").description("Rapport structuré (risques/suggestions/tests)").weight(0.5).testCommand(null).build(),
                            AcceptanceCriterion.builder().id("c3-2").description("Temps d'analyse < 30s sur un diff moyen").weight(0.5).testCommand(null).build()
                    ))
                    .prizes(List.of(
                            Prize.builder().rank(1).amount(1200.0).currency("EUR").build()
                    ))
                    .build();

            repo.saveAll(List.of(api, billing, ai));
        };
    }
}
