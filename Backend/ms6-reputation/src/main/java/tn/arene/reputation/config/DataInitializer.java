package tn.arene.reputation.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import tn.arene.reputation.dto.ProfileRequest;
import tn.arene.reputation.dto.ReputationEventRequest;
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.repositories.ReputationProfileRepository;
import tn.arene.reputation.services.IReputationService;

import java.util.List;
import java.util.UUID;

/** Donnees de demo chargees au demarrage (H2 en memoire). UUIDs fixes pour les tests .http. */
@Component
@Order(0)
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    public static final UUID DEV_AMINE = UUID.fromString("11111111-1111-1111-1111-111111111111");
    public static final UUID DEV_SARA = UUID.fromString("99999999-9999-9999-9999-999999999999");
    private static final UUID CHALLENGE_1 = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
    private static final UUID CHALLENGE_2 = UUID.fromString("11111111-1111-1111-1111-222222222222");

    private final IReputationService service;
    private final ReputationProfileRepository profiles;

    private static final UUID AMIRA = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID YOUSSEF = UUID.fromString("22222222-2222-2222-2222-333333333333");
    private static final UUID LINA = UUID.fromString("22222222-2222-2222-2222-444444444444");
    private static final UUID KARIM = UUID.fromString("22222222-2222-2222-2222-555555555555");
    private static final UUID SARAH = UUID.fromString("22222222-2222-2222-2222-666666666666");

    @Override
    public void run(String... args) {
        if (profiles.count() > 0) return;
        service.createProfile(new ProfileRequest(DEV_AMINE, "amine.dev", List.of("java", "spring")));
        service.createProfile(new ProfileRequest(DEV_SARA, "sara.codes", List.of("angular", "java")));
        service.ingest(new ReputationEventRequest(ReputationEventType.SUBMISSION_PASSED, DEV_AMINE, CHALLENGE_1, null, null));
        service.ingest(new ReputationEventRequest(ReputationEventType.CHALLENGE_WON, DEV_AMINE, CHALLENGE_1, null, null));
        service.ingest(new ReputationEventRequest(ReputationEventType.SUBMISSION_PASSED, DEV_SARA, CHALLENGE_1, null, null));
        service.createProfile(new ProfileRequest(AMIRA, "Amira Ben Salah", List.of("Java", "Spring Boot", "Docker")));
        service.createProfile(new ProfileRequest(YOUSSEF, "Youssef Trabelsi", List.of("Angular", "TypeScript")));
        service.createProfile(new ProfileRequest(LINA, "Lina Haddad", List.of("Python", "FastAPI")));
        service.createProfile(new ProfileRequest(KARIM, "Karim Mejri", List.of("Go", "Kubernetes", "DevOps")));
        service.createProfile(new ProfileRequest(SARAH, "Sarah Gharbi", List.of("Java", "Security", "PostgreSQL")));
        service.ingest(new ReputationEventRequest(ReputationEventType.CHALLENGE_WON, AMIRA, CHALLENGE_1, null, null));
        service.ingest(new ReputationEventRequest(ReputationEventType.SUBMISSION_PASSED, YOUSSEF, CHALLENGE_1, null, null));
        service.ingest(new ReputationEventRequest(ReputationEventType.SUBMISSION_PASSED, YOUSSEF, CHALLENGE_2, null, null));
        service.ingest(new ReputationEventRequest(ReputationEventType.CHALLENGE_WON, LINA, CHALLENGE_2, null, null));
        service.ingest(new ReputationEventRequest(ReputationEventType.SUBMISSION_PASSED, KARIM, CHALLENGE_1, null, null));
        service.ingest(new ReputationEventRequest(ReputationEventType.SUBMISSION_PASSED, SARAH, CHALLENGE_2, null, null));
    }
}
