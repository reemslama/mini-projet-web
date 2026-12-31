package tn.arene.soumission.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import tn.arene.soumission.client.ChallengeDto;
import tn.arene.soumission.client.ParticipantDto;
import tn.arene.soumission.entities.Submission;
import tn.arene.soumission.entities.SubmissionStatus;

/**
 * Projection enrichie d'une soumission avec les informations distantes
 * du candidat (MS2 Participants) et du défi (MS1 Challenges) via OpenFeign.
 */
public record SubmissionEnrichedResponse(
		UUID id,
		UUID challengeId,
		UUID applicantId,
		String repoUrl,
		String branch,
		SubmissionStatus status,
		String commitSha,
		LocalDateTime submittedAt,
		ParticipantDto applicant,
		ChallengeDto challenge,
		String challengeStatusNote) {

	public static SubmissionEnrichedResponse of(
			Submission submission,
			ParticipantDto applicant,
			ChallengeDto challenge,
			String challengeStatusNote) {
		return new SubmissionEnrichedResponse(
				submission.getId(),
				submission.getChallengeId(),
				submission.getApplicantId(),
				submission.getRepoUrl(),
				submission.getBranch(),
				submission.getStatus(),
				submission.getCommitSha(),
				submission.getSubmittedAt(),
				applicant,
				challenge,
				challengeStatusNote);
	}
}
