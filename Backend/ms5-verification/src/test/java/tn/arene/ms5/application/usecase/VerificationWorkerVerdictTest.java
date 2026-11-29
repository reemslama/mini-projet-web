package tn.arene.ms5.application.usecase;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import tn.arene.ms5.application.ManualOverrideException;
import tn.arene.ms5.application.port.EventPublisher;
import tn.arene.ms5.application.port.SandboxPort;
import tn.arene.ms5.application.port.VerificationStore;
import tn.arene.ms5.application.port.VerdictPublisher;
import tn.arene.ms5.domain.TestResult;
import tn.arene.ms5.domain.Verification;
import tn.arene.ms5.domain.VerificationStatus;

/** La restitution du verdict à MS3 est un effet de bord observable du worker. */
class VerificationWorkerVerdictTest {

	private static final UUID SUBMISSION = UUID.fromString("33333333-3333-3333-3333-333333333333");

	private Verification queued() {
		return Verification.launch(SUBMISSION, UUID.fromString("11111111-1111-1111-1111-111111111111"),
				UUID.fromString("22222222-2222-2222-2222-222222222222"), "https://github.com/arena/solution.git",
				"abc123", "main", "mvn test", "digest", 1, "postman");
	}

	private VerificationWorker worker(FakeStore store, VerdictPublisher verdicts, List<String> events) {
		SandboxPort sandbox = (id, repo, commit, command) -> new SandboxPort.Run(
				List.of(TestResult.pass("acceptance", 10L)), 0.83, 12L, "runner=fixture", "image");
		EventPublisher publisher = (type, id, payload) -> events.add(type);
		return new VerificationWorker(store, sandbox, publisher, verdicts, "http://localhost:8088");
	}

	@Test
	void publishesVerdictToMs3ThenEmitsCompletedEvent() {
		FakeStore store = new FakeStore();
		FakeVerdictPublisher verdicts = new FakeVerdictPublisher();
		List<String> events = new ArrayList<>();
		Verification verification = queued();
		store.saved = verification;

		worker(store, verdicts, events).run(verification);

		assertThat(verdicts.published).hasSize(1);
		assertThat(verdicts.published.get(0).submissionId()).isEqualTo(SUBMISSION);
		assertThat(verdicts.published.get(0).result().name()).isEqualTo("PASS");
		assertThat(verdicts.published.get(0).passed()).isEqualTo(1);
		assertThat(events).containsExactly("verification.completed");
		assertThat(verification.getStatus()).isEqualTo(VerificationStatus.COMPLETED);
	}

	@Test
	void manualOverrideInMs3MarksVerificationErrorAndSkipsEvent() {
		FakeStore store = new FakeStore();
		List<String> events = new ArrayList<>();
		VerdictPublisher verdicts = publication -> {
			throw new ManualOverrideException("verdict manuel existant");
		};
		Verification verification = queued();
		store.saved = verification;

		worker(store, verdicts, events).run(verification);

		assertThat(verification.getStatus()).isEqualTo(VerificationStatus.ERROR);
		assertThat(verification.getErrorCode()).isEqualTo("MANUAL_OVERRIDE");
		assertThat(events).isEmpty();
	}

	private static class FakeVerdictPublisher implements VerdictPublisher {
		private final List<VerdictPublication> published = new ArrayList<>();

		@Override
		public void publish(VerdictPublication verdict) {
			published.add(verdict);
		}
	}

	private static class FakeStore implements VerificationStore {
		private Verification saved;

		@Override
		public Verification save(Verification verification) {
			saved = verification;
			return verification;
		}

		@Override
		public Optional<Verification> findById(UUID id) {
			return Optional.ofNullable(saved);
		}

		@Override
		public Optional<Verification> findActiveByIdempotencyKey(String key) {
			return Optional.empty();
		}

		@Override
		public List<Verification> findBySubmissionId(UUID submissionId) {
			return saved == null ? List.of() : List.of(saved);
		}

		@Override
		public List<Verification> findQueued(int limit) {
			return List.of();
		}
	}
}
