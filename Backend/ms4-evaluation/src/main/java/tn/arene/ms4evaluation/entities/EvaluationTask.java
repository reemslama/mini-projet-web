package tn.arene.ms4evaluation.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvaluationTask {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private UUID submissionId;

    private UUID challengeId;

    private UUID applicantId;

    private UUID rubricId;

    private String status;

    private LocalDateTime receivedAt;
}