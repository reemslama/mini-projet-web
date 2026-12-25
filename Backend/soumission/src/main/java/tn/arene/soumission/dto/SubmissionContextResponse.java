package tn.arene.soumission.dto;

import tn.arene.soumission.dto.remote.ChallengeDto;
import tn.arene.soumission.dto.remote.ParticipantDto;

public record SubmissionContextResponse(
		SubmissionResponse submission,
		ChallengeDto challenge,
		ParticipantDto applicant) {
}
