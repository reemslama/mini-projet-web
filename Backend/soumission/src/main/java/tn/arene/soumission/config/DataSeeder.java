package tn.arene.soumission.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tn.arene.soumission.entities.Submission;
import tn.arene.soumission.entities.SubmissionStatus;
import tn.arene.soumission.repositories.SubmissionRepository;

import java.time.LocalDateTime;
import java.util.List;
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

    @Bean
    CommandLineRunner seedSubmissions(SubmissionRepository repo) {
        return args -> {
            if (repo.count() > 0) return;

            Submission s1 = new Submission();
            s1.setId(UUID.fromString("33333333-3333-3333-3333-333333333301"));
            s1.setChallengeId(CHALLENGE_1);
            s1.setApplicantId(AMIRA);
            s1.setRepoUrl("https://github.com/amira-bs/esport-tournament-api");
            s1.setBranch("main");
            s1.setCommitSha("a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2");
            s1.setStatus(SubmissionStatus.PASSED);
            s1.setSubmittedAt(LocalDateTime.now().minusDays(10));

            Submission s2 = new Submission();
            s2.setId(UUID.fromString("33333333-3333-3333-3333-333333333302"));
            s2.setChallengeId(CHALLENGE_1);
            s2.setApplicantId(YOUSSEF);
            s2.setRepoUrl("https://github.com/ytrabelsi/tournament-manager");
            s2.setBranch("main");
            s2.setCommitSha("b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3");
            s2.setStatus(SubmissionStatus.VERIFYING);
            s2.setSubmittedAt(LocalDateTime.now().minusDays(3));

            Submission s3 = new Submission();
            s3.setId(UUID.fromString("33333333-3333-3333-3333-333333333303"));
            s3.setChallengeId(CHALLENGE_1);
            s3.setApplicantId(LINA);
            s3.setRepoUrl("https://github.com/linahaddad/esport-api");
            s3.setBranch("develop");
            s3.setCommitSha("c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4");
            s3.setStatus(SubmissionStatus.SUBMITTED);
            s3.setSubmittedAt(LocalDateTime.now().minusDays(1));

            Submission s4 = new Submission();
            s4.setId(UUID.fromString("33333333-3333-3333-3333-333333333304"));
            s4.setChallengeId(CHALLENGE_2);
            s4.setApplicantId(AMIRA);
            s4.setRepoUrl("https://github.com/amira-bs/saas-billing-engine");
            s4.setBranch("main");
            s4.setCommitSha("d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5");
            s4.setStatus(SubmissionStatus.PASSED);
            s4.setSubmittedAt(LocalDateTime.now().minusDays(8));

            Submission s5 = new Submission();
            s5.setId(UUID.fromString("33333333-3333-3333-3333-333333333305"));
            s5.setChallengeId(CHALLENGE_2);
            s5.setApplicantId(KARIM);
            s5.setRepoUrl("https://github.com/karimmejri/billing-service");
            s5.setBranch("main");
            s5.setCommitSha("e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6");
            s5.setStatus(SubmissionStatus.SUBMITTED);
            s5.setSubmittedAt(LocalDateTime.now().minusHours(12));

            Submission s6 = new Submission();
            s6.setId(UUID.fromString("33333333-3333-3333-3333-333333333306"));
            s6.setChallengeId(CHALLENGE_1);
            s6.setApplicantId(SARAH);
            s6.setRepoUrl("https://github.com/sarahgharbi/tournament-platform");
            s6.setBranch("main");
            s6.setCommitSha("f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1");
            s6.setStatus(SubmissionStatus.REJECTED);
            s6.setSubmittedAt(LocalDateTime.now().minusDays(20));

            repo.saveAll(List.of(s1, s2, s3, s4, s5, s6));
        };
    }
}
