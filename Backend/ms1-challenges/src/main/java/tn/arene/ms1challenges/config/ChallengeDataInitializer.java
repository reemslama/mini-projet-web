package tn.arene.ms1challenges.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import tn.arene.ms1challenges.entities.Challenge;
import tn.arene.ms1challenges.entities.ChallengeStatus;
import tn.arene.ms1challenges.repositories.ChallengeRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Initialise quelques défis de démonstration au démarrage si la base H2 est vide.
 */
@Component
@Order(1)
@RequiredArgsConstructor
@Slf4j
public class ChallengeDataInitializer implements CommandLineRunner {

    private final ChallengeRepository challengeRepository;

    @Override
    public void run(String... args) {
        if (challengeRepository.count() > 0) {
            return;
        }

        Challenge openChallenge = Challenge.builder()
                .title("Architecture Microservices Spring Cloud")
                .description("Concevoir une architecture distribuée avec Eureka, OpenFeign et API Gateway.")
                .enterpriseId(UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"))
                .deadline(LocalDateTime.now().plusDays(30))
                .tags(List.of("java", "spring-cloud", "openfeign", "eureka"))
                .status(ChallengeStatus.PUBLISHED)
                .createdAt(LocalDateTime.now().minusDays(2))
                .publishedAt(LocalDateTime.now().minusDays(1))
                .build();

        Challenge closedChallenge = Challenge.builder()
                .title("Challenge Clôturé (Test 409 Conflict)")
                .description("Défi déjà clôturé utilisé pour vérifier le rejet des candidatures et soumissions.")
                .enterpriseId(UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"))
                .deadline(LocalDateTime.now().plusDays(15))
                .tags(List.of("java", "archived"))
                .status(ChallengeStatus.CLOSED)
                .createdAt(LocalDateTime.now().minusDays(10))
                .publishedAt(LocalDateTime.now().minusDays(8))
                .build();

        Challenge savedOpen = challengeRepository.save(openChallenge);
        Challenge savedClosed = challengeRepository.save(closedChallenge);
        log.info("Défis de démo initialisés : PUBLISHED={}, CLOSED={}", savedOpen.getId(), savedClosed.getId());
    }
}
