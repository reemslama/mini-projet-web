package tn.arene.ms4evaluation.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import tn.arene.ms4evaluation.config.RabbitMQConfig;
import tn.arene.ms4evaluation.entities.EvaluationTask;
import tn.arene.ms4evaluation.entities.Rubric;
import tn.arene.ms4evaluation.events.SubmissionEligibleEvent;
import tn.arene.ms4evaluation.repositories.EvaluationTaskRepository;
import tn.arene.ms4evaluation.repositories.RubricRepository;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class SubmissionEventConsumer {

    private final EvaluationTaskRepository taskRepository;
    private final RubricRepository rubricRepository;

    @Transactional
    @RabbitListener(queues = RabbitMQConfig.SUBMISSION_QUEUE)
    public void receiveSubmission(
            SubmissionEligibleEvent event) {

        if (event.submissionId() == null
                || event.challengeId() == null
                || event.applicantId() == null) {

            throw new IllegalArgumentException(
                    "Evenement de soumission invalide");
        }

        if (taskRepository.existsBySubmissionId(
                event.submissionId())) {

            log.info("Soumission deja recue : {}",
                    event.submissionId());

            return;
        }

        Rubric rubric = rubricRepository
                .findByChallengeId(event.challengeId())
                .orElse(null);

        EvaluationTask task = EvaluationTask.builder()
                .submissionId(event.submissionId())
                .challengeId(event.challengeId())
                .applicantId(event.applicantId())
                .rubricId(rubric != null ? rubric.getId() : null)
                .status(rubric != null
                        ? "READY_FOR_EVALUATION"
                        : "WAITING_FOR_RUBRIC")
                .receivedAt(LocalDateTime.now())
                .build();

        taskRepository.save(task);

        log.info("Tache evaluation creee : {}",
                event.submissionId());
    }
}