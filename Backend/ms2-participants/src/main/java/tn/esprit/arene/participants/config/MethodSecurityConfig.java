package tn.esprit.arene.participants.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;

/**
 * Active @PreAuthorize uniquement lorsque la sécurité Keycloak de MS2 est activée.
 */
@Configuration
@EnableMethodSecurity
@ConditionalOnProperty(name = "ms2.security.enabled", havingValue = "true", matchIfMissing = true)
public class MethodSecurityConfig {
}
