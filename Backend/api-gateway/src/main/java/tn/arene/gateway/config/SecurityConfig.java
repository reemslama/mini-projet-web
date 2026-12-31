package tn.arene.gateway.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;

/**
 * Edge authentication: validates Keycloak JWTs before routing to microservices.
 * Public catalogue/ranking/auth routes remain readable without a token; every
 * other service call requires a valid bearer token. Services still revalidate
 * the token and enforce their own role matrix (defense in depth).
 *
 * Le mode ouvert (gateway.security.enabled=false) est réservé aux tests locaux
 * sans Keycloak, sur le modèle des autres microservices Arène (*.security.enabled).
 */
@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    @ConditionalOnProperty(name = "gateway.security.enabled", havingValue = "false")
    public SecurityWebFilterChain openSecurityFilterChain(ServerHttpSecurity http) {
        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .authorizeExchange(exchange -> exchange.anyExchange().permitAll())
                .build();
    }

    @Bean
    @ConditionalOnProperty(name = "gateway.security.enabled", havingValue = "true", matchIfMissing = true)
    public SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http) {
        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .authorizeExchange(exchanges -> exchanges
                        .pathMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .pathMatchers(
                                "/eureka/**",
                                "/actuator/health",
                                "/actuator/health/**", "/actuator/prometheus",
                                "/actuator/info",
                                "/v3/api-docs/**",
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/fallback/**",
                                "/ms*/v3/api-docs/**",
                                "/ms*/swagger-ui/**"
                        ).permitAll()
                        .pathMatchers(HttpMethod.POST, "/ms2/api/auth/register").permitAll()
                        .pathMatchers(HttpMethod.GET, "/ms1/api/challenges", "/ms1/api/challenges/**").permitAll()
                        .pathMatchers(HttpMethod.GET, "/ms6/api/rankings", "/ms6/api/rankings/**").permitAll()
                        .pathMatchers(HttpMethod.GET, "/ms6/api/developers/*/reputation", "/ms6/api/developers/*/badges").permitAll()
                        .pathMatchers("/ms1/**", "/ms2/**", "/ms3/**", "/ms4/**", "/ms5/**", "/ms6/**", "/ms8/**")
                        .authenticated()
                        .anyExchange().permitAll())
                .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()))
                .build();
    }
}
