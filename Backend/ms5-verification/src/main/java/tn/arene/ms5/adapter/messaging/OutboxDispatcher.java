package tn.arene.ms5.adapter.messaging;

import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import tn.arene.ms5.adapter.integration.KeycloakTokenProvider;
import tn.arene.ms5.adapter.persistence.OutboxEventEntity;
import tn.arene.ms5.adapter.persistence.OutboxEventJpaRepository;

/**
 * Publisher d'outbox : DB d'abord, broker ensuite.
 * En production (ms5.messaging.enabled=true), les événements sont publiés sur
 * « arene.exchange » avec la clé de routage et le header AMQP Authorization
 * (JWT utilisateur ou token de compte de service Keycloak).
 */
@Component
public class OutboxDispatcher {

	private static final Logger log = LoggerFactory.getLogger(OutboxDispatcher.class);

	private final OutboxEventJpaRepository repository;
	private final int batch;
	private final boolean messagingEnabled;
	private final ObjectProvider<RabbitTemplate> rabbitTemplate;
	private final ObjectProvider<KeycloakTokenProvider> tokenProvider;

	public OutboxDispatcher(OutboxEventJpaRepository repository,
			@Value("${ms5.outbox.batch:100}") int batch,
			@Value("${ms5.messaging.enabled:false}") boolean messagingEnabled,
			ObjectProvider<RabbitTemplate> rabbitTemplate,
			ObjectProvider<KeycloakTokenProvider> tokenProvider) {
		this.repository = repository;
		this.batch = batch;
		this.messagingEnabled = messagingEnabled;
		this.rabbitTemplate = rabbitTemplate;
		this.tokenProvider = tokenProvider;
	}

	@Scheduled(fixedDelayString = "${ms5.outbox.poll-ms:500}")
	@Transactional
	public void dispatch() {
		List<OutboxEventEntity> pending = repository.findByStatusInAndAvailableAtBefore(
				List.of("NEW", "FAILED"), LocalDateTime.now(), PageRequest.of(0, batch));
		for (OutboxEventEntity event : pending) {
			event.setAttempts(event.getAttempts() + 1);
			try {
				if (messagingEnabled) {
					publish(event);
				} else {
					log.info("publish (mode local sans broker) {} → {} ({})",
							event.getEventType(), event.getRoutingKey(), event.getId());
				}
				event.setStatus("PUBLISHED");
				event.setPublishedAt(LocalDateTime.now());
			} catch (AmqpException | IllegalStateException exception) {
				event.setStatus("FAILED");
				log.warn("Échec publication outbox {} → {} ({}) : {}",
						event.getEventType(), event.getRoutingKey(), event.getId(), exception.getMessage());
			}
		}
	}

	private void publish(OutboxEventEntity event) {
		RabbitTemplate template = rabbitTemplate.getObject();
		KeycloakTokenProvider tokens = tokenProvider.getObject();
		String payload = event.getEventType() + ":" + event.getId();
		template.convertAndSend(Ms5RabbitConfig.ARENE_EXCHANGE, event.getRoutingKey(), payload, message -> {
			String authorization = tokens.bearerToken();
			if (authorization != null && !authorization.isBlank()) {
				message.getMessageProperties().setHeader("Authorization", authorization);
			}
			return message;
		});
		log.info("Event AMQP envoyé → {}/{} : {}", Ms5RabbitConfig.ARENE_EXCHANGE, event.getRoutingKey(), payload);
	}
}
