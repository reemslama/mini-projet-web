package tn.arene.ms5.adapter.integration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import tn.arene.ms5.application.port.VerdictPublisher;

/**
 * Mode local/tests : le verdict reste dans MS5 et dans l'outbox, aucun appel MS3.
 * Activer la restitution avec -Dms5.verdict.publish.enabled=true.
 */
@Component
@ConditionalOnProperty(name = "ms5.verdict.publish.enabled", havingValue = "false", matchIfMissing = true)
public class LoggingVerdictPublisher implements VerdictPublisher {

	private static final Logger log = LoggerFactory.getLogger(LoggingVerdictPublisher.class);

	@Override
	public void publish(VerdictPublication verdict) {
		log.info("verdict {} restitué à MS5 uniquement (ms5.verdict.publish.enabled=false) — "
				+ "PUT MS3 ignoré pour {}", verdict.result(), verdict.submissionId());
	}
}
