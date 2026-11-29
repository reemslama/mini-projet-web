package tn.arene.ms5.application.port;

import java.time.LocalDateTime;
import java.util.UUID;

import tn.arene.ms5.domain.VerdictResult;

/** Restitution du verdict à MS3 (PUT /api/submissions/{id}/verdict). */
public interface VerdictPublisher {

	record VerdictPublication(UUID submissionId, VerdictResult result, int passed, int failed, int total,
			Double coverage, String logsUrl, LocalDateTime verifiedAt) {
	}

	void publish(VerdictPublication verdict);
}
