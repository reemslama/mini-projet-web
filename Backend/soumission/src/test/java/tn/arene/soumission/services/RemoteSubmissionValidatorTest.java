package tn.arene.soumission.services;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import feign.FeignException;
import feign.Request;
import feign.RetryableException;
import feign.codec.DecodeException;
import tn.arene.soumission.clients.ChallengeClient;
import tn.arene.soumission.clients.ParticipantClient;
import tn.arene.soumission.dto.remote.ChallengeDto;
import tn.arene.soumission.dto.remote.ParticipantDto;
import tn.arene.soumission.exceptions.BadGatewayException;
import tn.arene.soumission.exceptions.ConflictException;
import tn.arene.soumission.exceptions.RemoteServiceUnavailableException;
import tn.arene.soumission.exceptions.ResourceNotFoundException;

/** Traduction des erreurs Feign (404 / 409 / 502 / 503) côté MS3. */
@ExtendWith(MockitoExtension.class)
class RemoteSubmissionValidatorTest {

	private static final UUID CHALLENGE_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
	private static final UUID APPLICANT_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

	@Mock
	private ChallengeClient challengeClient;

	@Mock
	private ParticipantClient participantClient;

	private RemoteSubmissionValidator validator(boolean enabled) {
		return new RemoteSubmissionValidator(challengeClient, participantClient, enabled);
	}

	private static ChallengeDto openChallenge() {
		return new ChallengeDto(CHALLENGE_ID, "Défi", "PUBLISHED", LocalDateTime.now().plusDays(1));
	}

	private static ParticipantDto participant() {
		return new ParticipantDto(APPLICANT_ID, "dev@example.com", "dev");
	}

	private static Request request() {
		return Request.create(Request.HttpMethod.GET,
				"http://ms1-challenges/api/challenges/" + CHALLENGE_ID,
				Map.of(), null, StandardCharsets.UTF_8);
	}

	@Test
	void disabledValidationSkipsEveryRemoteCall() {
		assertThatCode(() -> validator(false).validate(CHALLENGE_ID, APPLICANT_ID)).doesNotThrowAnyException();
		verifyNoInteractions(challengeClient, participantClient);
	}

	@Test
	void acceptsExistingChallengeAndParticipant() {
		when(challengeClient.findById(CHALLENGE_ID)).thenReturn(openChallenge());
		when(participantClient.findById(APPLICANT_ID)).thenReturn(participant());

		assertThatCode(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID)).doesNotThrowAnyException();
		verify(challengeClient).findById(CHALLENGE_ID);
		verify(participantClient).findById(APPLICANT_ID);
	}

	@Test
	void mapsRemote404OnChallengeToNotFound() {
		when(challengeClient.findById(CHALLENGE_ID))
				.thenThrow(new FeignException.NotFound("not found", request(), null, Map.of()));

		assertThatThrownBy(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID))
				.isInstanceOf(ResourceNotFoundException.class)
				.hasMessageContaining("Défi introuvable");
	}

	@Test
	void mapsRemote409OnChallengeToConflict() {
		when(challengeClient.findById(CHALLENGE_ID))
				.thenThrow(new FeignException.Conflict("conflict", request(), null, Map.of()));

		assertThatThrownBy(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID))
				.isInstanceOf(ConflictException.class);
	}

	@Test
	void rejectsAClosedChallengeWithConflict() {
		when(challengeClient.findById(CHALLENGE_ID))
				.thenReturn(new ChallengeDto(CHALLENGE_ID, "Défi", "CLOSED", null));

		assertThatThrownBy(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID))
				.isInstanceOf(ConflictException.class)
				.hasMessageContaining("n'accepte pas de soumission");
	}

	@Test
	void rejectsAnExpiredDeadlineWithConflict() {
		when(challengeClient.findById(CHALLENGE_ID))
				.thenReturn(new ChallengeDto(CHALLENGE_ID, "Défi", "PUBLISHED", LocalDateTime.now().minusMinutes(1)));

		assertThatThrownBy(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID))
				.isInstanceOf(ConflictException.class)
				.hasMessageContaining("Date limite dépassée");
	}

	@Test
	void mapsRemote404OnParticipantToNotFound() {
		when(challengeClient.findById(CHALLENGE_ID)).thenReturn(openChallenge());
		when(participantClient.findById(APPLICANT_ID))
				.thenThrow(new FeignException.NotFound("not found", request(), null, Map.of()));

		assertThatThrownBy(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID))
				.isInstanceOf(ResourceNotFoundException.class)
				.hasMessageContaining("Candidat introuvable");
	}

	@Test
	void mapsUnreachableProviderTo503() {
		when(challengeClient.findById(CHALLENGE_ID))
				.thenThrow(new RetryableException(-1, "connection refused", Request.HttpMethod.GET,
						(Long) null, request()));

		assertThatThrownBy(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID))
				.isInstanceOf(RemoteServiceUnavailableException.class);
	}

	@Test
	void mapsUndecodableJsonTo502() {
		when(challengeClient.findById(CHALLENGE_ID))
				.thenThrow(new DecodeException(200, "cannot deserialize", request()));

		assertThatThrownBy(() -> validator(true).validate(CHALLENGE_ID, APPLICANT_ID))
				.isInstanceOf(BadGatewayException.class);
	}
}
