package tn.arene.ms5.adapter.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import feign.FeignException;
import feign.Request;
import feign.RetryableException;
import feign.codec.DecodeException;
import tn.arene.ms5.adapter.integration.dto.SubmissionDto;
import tn.arene.ms5.application.BadGatewayException;
import tn.arene.ms5.application.RemoteServiceUnavailableException;
import tn.arene.ms5.application.port.SubmissionGateway.Snapshot;

/** Traduction des erreurs Feign (404 / 502 / 503) côté MS5. */
@ExtendWith(MockitoExtension.class)
class FeignSubmissionGatewayTest {

	private static final UUID SUBMISSION_ID = UUID.fromString("33333333-3333-3333-3333-333333333333");
	private static final UUID CHALLENGE_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
	private static final UUID APPLICANT_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

	@Mock
	private SubmissionFeignClient client;

	@InjectMocks
	private FeignSubmissionGateway gateway;

	private static Request request() {
		return Request.create(Request.HttpMethod.GET,
				"http://ms3-soumissions/api/submissions/" + SUBMISSION_ID,
				Map.of(), null, StandardCharsets.UTF_8);
	}

	@Test
	void mapsRemoteSubmissionToSnapshot() {
		when(client.findById(SUBMISSION_ID)).thenReturn(new SubmissionDto(
				SUBMISSION_ID, CHALLENGE_ID, APPLICANT_ID,
				"https://github.com/example/solution.git", "feature/optimize", "abc123"));

		Snapshot snapshot = gateway.find(SUBMISSION_ID).orElseThrow();

		assertThat(snapshot.submissionId()).isEqualTo(SUBMISSION_ID);
		assertThat(snapshot.challengeId()).isEqualTo(CHALLENGE_ID);
		assertThat(snapshot.applicantId()).isEqualTo(APPLICANT_ID);
		assertThat(snapshot.branch()).isEqualTo("feature/optimize");
		assertThat(snapshot.commitSha()).isEqualTo("abc123");
	}

	@Test
	void defaultsMissingBranchToMain() {
		when(client.findById(SUBMISSION_ID)).thenReturn(new SubmissionDto(
				SUBMISSION_ID, CHALLENGE_ID, APPLICANT_ID,
				"https://github.com/example/solution.git", null, null));

		assertThat(gateway.find(SUBMISSION_ID).orElseThrow().branch()).isEqualTo("main");
	}

	@Test
	void mapsRemote404ToEmpty() {
		when(client.findById(SUBMISSION_ID))
				.thenThrow(new FeignException.NotFound("not found", request(), null, Map.of()));

		assertThat(gateway.find(SUBMISSION_ID)).isEmpty();
	}

	@Test
	void mapsUnreachableMs3To503() {
		when(client.findById(SUBMISSION_ID))
				.thenThrow(new RetryableException(-1, "connection refused", Request.HttpMethod.GET,
						(Long) null, request()));

		assertThatThrownBy(() -> gateway.find(SUBMISSION_ID))
				.isInstanceOf(RemoteServiceUnavailableException.class);
	}

	@Test
	void mapsUndecodableJsonTo502() {
		when(client.findById(SUBMISSION_ID))
				.thenThrow(new DecodeException(200, "cannot deserialize", request()));

		assertThatThrownBy(() -> gateway.find(SUBMISSION_ID))
				.isInstanceOf(BadGatewayException.class);
	}

	@Test
	void mapsIncompletePayloadTo502() {
		when(client.findById(SUBMISSION_ID)).thenReturn(new SubmissionDto(
				SUBMISSION_ID, null, APPLICANT_ID, "https://github.com/example/solution.git", "main", null));

		assertThatThrownBy(() -> gateway.find(SUBMISSION_ID))
				.isInstanceOf(BadGatewayException.class);
	}
}
