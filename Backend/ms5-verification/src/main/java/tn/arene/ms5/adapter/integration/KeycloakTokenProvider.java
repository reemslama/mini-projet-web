package tn.arene.ms5.adapter.integration;

import java.time.Instant;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

/**
 * Propagation du JWT dans les appels MS5 -> MS3 (sync Feign/RestClient et async AMQP).
 *
 * <p>Quand la requête courante porte un token utilisateur (SecurityContext), il est
 * propagé tel quel. Pour les traitements de fond (VerificationWorker, OutboxDispatcher,
 * @RabbitListener) sans SecurityContext, un token de compte de service est obtenu via
 * client_credentials sur le client Keycloak « arene-service » et mis en cache.</p>
 */
@Component
public class KeycloakTokenProvider {

	private static final Logger log = LoggerFactory.getLogger(KeycloakTokenProvider.class);

	private final RestClient client;
	private final String tokenUri;
	private final String clientId;
	private final String clientSecret;
	private volatile String cachedToken;
	private volatile Instant expiresAt = Instant.EPOCH;

	@Autowired
	public KeycloakTokenProvider(
			@Value("${ms5.keycloak.token-uri:http://localhost:8180/realms/arene/protocol/openid-connect/token}") String tokenUri,
			@Value("${ms5.keycloak.client-id:arene-service}") String clientId,
			@Value("${ms5.keycloak.client-secret:}") String clientSecret) {
		this(RestClient.builder().build(), tokenUri, clientId, clientSecret);
	}

	/** Constructeur de test : client HTTP injecté. */
	KeycloakTokenProvider(RestClient client, String tokenUri, String clientId, String clientSecret) {
		this.client = client;
		this.tokenUri = tokenUri;
		this.clientId = clientId;
		this.clientSecret = clientSecret;
	}

	/** Retourne « Bearer &lt;token&gt; » ou une chaîne vide si aucun jeton n'est disponible. */
	public String bearerToken() {
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		if (authentication instanceof JwtAuthenticationToken jwt && authentication.isAuthenticated()) {
			return "Bearer " + jwt.getToken().getTokenValue();
		}
		String token = serviceToken();
		return token == null ? "" : "Bearer " + token;
	}

	private synchronized String serviceToken() {
		if (clientSecret == null || clientSecret.isBlank()) {
			return null;
		}
		if (cachedToken != null && Instant.now().isBefore(expiresAt)) {
			return cachedToken;
		}
		MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
		form.add("grant_type", "client_credentials");
		form.add("client_id", clientId);
		form.add("client_secret", clientSecret);
		Map<?, ?> response = client.post().uri(tokenUri)
				.header("Content-Type", "application/x-www-form-urlencoded")
				.body(form)
				.retrieve()
				.body(Map.class);
		if (response == null) {
			return null;
		}
		cachedToken = (String) response.get("access_token");
		Object expiresIn = response.get("expires_in");
		long seconds = expiresIn instanceof Number number ? number.longValue() : 60L;
		expiresAt = Instant.now().plusSeconds(Math.max(0, seconds - 30));
		log.debug("Token compte de service Keycloak obtenu pour {}", clientId);
		return cachedToken;
	}

	/** Efface le cache (utile après rotation de secret ou 401). */
	public synchronized void invalidate() {
		cachedToken = null;
		expiresAt = Instant.EPOCH;
	}
}
