package tn.arene.ms4evaluation.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.arene.ms4evaluation.entities.Rubric;

import java.util.Optional;
import java.util.UUID;

public interface RubricRepository
        extends JpaRepository<Rubric, UUID> {

    boolean existsByChallengeId(UUID challengeId);

    Optional<Rubric> findByChallengeId(UUID challengeId);
}