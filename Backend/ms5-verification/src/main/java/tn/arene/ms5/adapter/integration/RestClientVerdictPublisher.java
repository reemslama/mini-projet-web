package tn.arene.ms5.adapter.integration;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Supplier;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.ms5.application.ManualOverrideException;
import tn.arene.ms5.application.VerdictDeliveryException;
import tn.arene.ms5.application.port.VerdictPublisher;

/**
 * Restitution HTTP du verdict à MS3 : GET d'idempotence puis PUT du schéma contrat.
 * Le baseUrl peut pointer la Gateway (ex. http://localhost:8088/ms3).
 */
@Component
@ConditionalOnProperty(name = "ms5.verdict.publish.enabled", havingValue = "true")
public class RestClientVerdictPublisher implements VerdictPublisher {

	private static final Logger log = LoggerFactory.getLogger(RestClientVerdictPublisher.class);

	private final RestClient client;
	private final ObjectMapper mapper;
	private final long[] retryDelaysMs;
	private final Supplier<String> authorizationSupplier;

	@Autowired
	public RestClientVerdictPublisher(
			@Value("${ms3.url:http://localhost:8083}") String baseUrl,
			@Value("${ms5.verdict.publish.retry-delays-ms:2000,10000,60000}") String retryDelaysMs,
			ObjectMapper mapper, KeycloakTokenProvider tokenProvider) {
		this(RestClient.builder().baseUrl(baseUrl).build(), retryDelaysMs, mapper, tokenProvider::bearerToken);
	}

	/** Constructeur de test : client déjà configuré (MockRestServiceServer). */
	RestClientVerdictPublisher(RestClient client, String retryDelaysMs, ObjectMapper mapper) {
		this(client, retryDelaysMs, mapper, () -> "");
	}

	RestClientVerdictPublisher(RestClient client, String retryDelaysMs, ObjectMapper mapper,
			Supplier<String> authorizationSupplier) {
		this.client = client;
		this.mapper = mapper;
		this.authorizationSupplier = authorizationSupplier;
		this.retryDelaysMs = Arrays.stream(retryDelaysMs.split(","))
				.map(String::trim)
				.filter(value -> !value.isEmpty())
				.mapToLong(Long::parseLong)
				.toArray();
	}

	@Override
	public void publish(VerdictPublication verdict) {
		UUID submissionId = verdict.submissionId();
		Map<?, ?> existing = findExisting(submissionId);
		if (existing != null) {
			if (matches(existing, verdict)) {
				log.info("verdict MS3 déjà présent pour {} — PUT ignoré (idempotent)", submissionId);
				return;
			}
			throw new ManualOverrideException(
					"Un verdict manuel distinct existe déjà dans MS3 pour " + submissionId);
		}
		putWithRetry(verdict);
	}

	private Map<?, ?> findExisting(UUID submissionId) {
		try {
			String body = client.get().uri("/api/submissions/{id}/verdict", submissionId)
					.headers(this::applyAuthorization)
					.retrieve().body(String.class);
			if (body == null || body.isBlank()) return null;
			return mapper.readValue(body, Map.class);
		} catch (RestClientResponseException exception) {
			if (exception.getStatusCode().value() == 404) return null;
			throw new VerdictDeliveryException(
					"Lecture du verdict MS3 impossible pour " + submissionId, exception);
		} catch (RestClientException | java.io.IOException exception) {
			throw new VerdictDeliveryException(
					"Lecture du verdict MS3 impossible pour " + submissionId, exception);
		}
	}

	private void putWithRetry(VerdictPublication verdict) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("submissionId", verdict.submissionId().toString());
		body.put("result", verdict.result().name());
		body.put("passed", verdict.passed());
		body.put("failed", verdict.failed());
		body.put("total", verdict.total());
		body.put("coverage", verdict.coverage());
		body.put("logsUrl", verdict.logsUrl());
		body.put("verifiedAt", verdict.verifiedAt() == null ? null : verdict.verifiedAt().toString());

		RestClientException last = null;
		for (int attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
			try {
				client.put().uri("/api/submissions/{id}/verdict", verdict.submissionId())
						.headers(this::applyAuthorization)
						.contentType(MediaType.APPLICATION_JSON)
						.body(body)
						.retrieve().toBodilessEntity();
				log.info("verdict restitué à MS3 pour {} ({} {})",
						verdict.submissionId(), verdict.result(), verdict.passed() + "/" + verdict.total());
				return;
			} catch (RestClientException exception) {
				last = exception;
				if (attempt < retryDelaysMs.length) {
					log.warn("PUT verdict MS3 échoué pour {} (tentative {}/{}) : {}",
							verdict.submissionId(), attempt + 1, retryDelaysMs.length + 1,
							exception.getMessage());
					sleep(retryDelaysMs[attempt]);
				}
			}
		}
		throw new VerdictDeliveryException(
				"Impossible de restituer le verdict à MS3 pour " + verdict.submissionId(), last);
	}

	private void applyAuthorization(org.springframework.http.HttpHeaders headers) {
		String authorization = authorizationSupplier.get();
		if (authorization != null && !authorization.isBlank()) {
			headers.set("Authorization", authorization);
		}
	}

	private static void sleep(long delayMs) {
		if (delayMs <= 0) return;
		try {
			Thread.sleep(delayMs);
		} catch (InterruptedException exception) {
			Thread.currentThread().interrupt();
		}
	}

	private static boolean matches(Map<?, ?> existing, VerdictPublication expected) {
		return Objects.equals(String.valueOf(existing.get("result")), expected.result().name())
				&& Objects.equals(String.valueOf(existing.get("passed")), String.valueOf(expected.passed()))
				&& Objects.equals(String.valueOf(existing.get("failed")), String.valueOf(expected.failed()))
				&& Objects.equals(String.valueOf(existing.get("total")), String.valueOf(expected.total()))
				&& sameCoverage(existing.get("coverage"), expected.coverage())
				&& Objects.equals(existing.get("logsUrl"), expected.logsUrl());
	}

	private static boolean sameCoverage(Object actual, Double expected) {
		if (expected == null) return actual == null || "null".equals(String.valueOf(actual));
		if (actual == null) return false;
		try {
			return new BigDecimal(String.valueOf(actual)).compareTo(BigDecimal.valueOf(expected)) == 0;
		} catch (NumberFormatException exception) {
			return false;
		}
	}
}
