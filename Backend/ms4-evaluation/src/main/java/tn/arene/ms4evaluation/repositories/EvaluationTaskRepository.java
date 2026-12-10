package tn.arene.ms4evaluation.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.arene.ms4evaluation.entities.EvaluationTask;

import java.util.UUID;

public interface EvaluationTaskRepository
        extends JpaRepository<EvaluationTask, UUID> {

    boolean existsBySubmissionId(UUID submissionId);
}