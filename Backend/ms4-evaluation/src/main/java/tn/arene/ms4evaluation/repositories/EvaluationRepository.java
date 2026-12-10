package tn.arene.ms4evaluation.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.arene.ms4evaluation.entities.Evaluation;

import java.util.List;
import java.util.UUID;

public interface EvaluationRepository
        extends JpaRepository<Evaluation, UUID> {

    boolean existsBySubmissionIdAndExpert_Id(
            UUID submissionId, UUID expertId);

    List<Evaluation> findBySubmissionId(UUID submissionId);
}