package tn.arene.reputation.services.impl;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import tn.arene.reputation.entities.ReputationEvent;
import tn.arene.reputation.entities.ReputationEventType;
import tn.arene.reputation.entities.ReputationProfile;
import tn.arene.reputation.repositories.ReputationProfileRepository;
import tn.arene.reputation.services.impl.BadgeRules;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Configuration
@Order(1)
public class DataSeeder {

    private static final UUID CHALLENGE_1 = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID CHALLENGE_2 = UUID.fromString("11111111-1111-1111-1111-222222222222");
    private static final UUID CHALLENGE_3 = UUID.fromString("11111111-1111-1111-1111-333333333333");

    private static final UUID AMIRA   = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID YOUSSEF = UUID.fromString("22222222-2222-2222-2222-333333333333");
    private static final UUID LINA    = UUID.fromString("22222222-2222-2222-2222-444444444444");
    private static final UUID KARIM   = UUID.fromString("22222222-2222-2222-2222-555555555555");
    private static final UUID SARAH   = UUID.fromString("22222222-2222-2222-2222-666666666666");

    @Bean
    @Order(1)
    CommandLineRunner seedReputation(ReputationProfileRepository profiles) {
        return args -> {
            if (profiles.count() > 0) return;

            ReputationProfile amira = ReputationProfile.of(AMIRA, "Amira Ben Salah");
            amira.setSkills(List.of("Java", "Spring Boot", "Docker", "Microservices"));
            amira.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_PASSED, AMIRA, CHALLENGE_1, null, LocalDateTime.now().minusDays(40)));
            amira.apply(ReputationEvent.of(ReputationEventType.CHALLENGE_WON, AMIRA, CHALLENGE_1, null, LocalDateTime.now().minusDays(30)));
            amira.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_PASSED, AMIRA, CHALLENGE_2, null, LocalDateTime.now().minusDays(12)));
            BadgeRules.applyTo(amira);

            ReputationProfile youssef = ReputationProfile.of(YOUSSEF, "Youssef Trabelsi");
            youssef.setSkills(List.of("Angular", "TypeScript", "UI/UX"));
            youssef.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_PASSED, YOUSSEF, CHALLENGE_1, null, LocalDateTime.now().minusDays(25)));
            youssef.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_PASSED, YOUSSEF, CHALLENGE_3, null, LocalDateTime.now().minusDays(5)));
            BadgeRules.applyTo(youssef);

            ReputationProfile lina = ReputationProfile.of(LINA, "Lina Haddad");
            lina.setSkills(List.of("Python", "FastAPI", "Data"));
            lina.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_PASSED, LINA, CHALLENGE_2, null, LocalDateTime.now().minusDays(10)));
            lina.apply(ReputationEvent.of(ReputationEventType.CHALLENGE_WON, LINA, CHALLENGE_2, null, LocalDateTime.now().minusDays(2)));
            BadgeRules.applyTo(lina);

            ReputationProfile karim = ReputationProfile.of(KARIM, "Karim Mejri");
            karim.setSkills(List.of("Go", "Kubernetes", "DevOps"));
            karim.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_PASSED, KARIM, CHALLENGE_3, null, LocalDateTime.now().minusDays(7)));
            BadgeRules.applyTo(karim);

            ReputationProfile sarah = ReputationProfile.of(SARAH, "Sarah Gharbi");
            sarah.setSkills(List.of("Java", "Security", "PostgreSQL"));
            sarah.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_REJECTED, SARAH, CHALLENGE_1, null, LocalDateTime.now().minusDays(20)));
            sarah.apply(ReputationEvent.of(ReputationEventType.SUBMISSION_PASSED, SARAH, CHALLENGE_2, null, LocalDateTime.now().minusDays(3)));
            BadgeRules.applyTo(sarah);

            profiles.saveAll(List.of(amira, youssef, lina, karim, sarah));
        };
    }
}
