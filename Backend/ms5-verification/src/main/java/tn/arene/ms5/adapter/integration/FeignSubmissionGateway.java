package tn.arene.ms5.adapter.integration;

import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import feign.FeignException;
import feign.codec.DecodeException;
import tn.arene.ms5.adapter.integration.dto.SubmissionDto;
import tn.arene.ms5.application.BadGatewayException;
import tn.arene.ms5.application.RemoteServiceUnavailableException;
import tn.arene.ms5.application.port.SubmissionGateway;

/**
 * Client synchrone MS3 via OpenFeign : le nom "ms3-soumissions" est résolu par
 * Eureka, sans URL ni port écrits en dur.
 *
 * <p>404 -> Optional.empty() (l'use case répond 404), JSON illisible -> 502,
 * fournisseur arrêté ou absent d'Eureka -> 503.</p>
 */
@Component
@ConditionalOnProperty(name = "ms5.enrichment.mode", havingValue = "feign")
public class FeignSubmissionGateway implements SubmissionGateway {

	private static final Logger log = LoggerFactory.getLogger(FeignSubmissionGateway.class);

	private final SubmissionFeignClient client;

	public FeignSubmissionGateway(SubmissionFeignClient client) {
		this.client = client;
	}

	@Override
	public Optional<Snapshot> find(UUID submissionId) {
		try {
			SubmissionDto submission = client.findById(submissionId);
			if (submission == null || submission.id() == null || submission.challengeId() == null) {
				throw new BadGatewayException(
						"Réponse incomplète de ms3-soumissions pour la soumission " + submissionId);
			}
			log.debug("soumission {} enrichie via Eureka (challenge={})",
					submissionId, submission.challengeId());
			return Optional.of(new Snapshot(
					submission.id(),
					submission.challengeId(),
					submission.applicantId(),
					submission.repoUrl(),
					submission.branch() == null ? "main" : submission.branch(),
					submission.commitSha()));
		} catch (DecodeException exception) {
			throw new BadGatewayException(
					"Réponse JSON illisible de ms3-soumissions pour la soumission " + submissionId, exception);
		} catch (FeignException.NotFound exception) {
			return Optional.empty();
		} catch (FeignException exception) {
			if (exception.status() == 404) {
				return Optional.empty();
			}
			throw new RemoteServiceUnavailableException(
					"ms3-soumissions indisponible pour la soumission " + submissionId, exception);
		}
	}
}
