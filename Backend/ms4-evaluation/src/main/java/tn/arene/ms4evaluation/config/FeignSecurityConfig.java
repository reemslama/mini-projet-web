package tn.arene.ms4evaluation.config;

import feign.RequestInterceptor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

@Configuration
@Slf4j
public class FeignSecurityConfig {

    @Bean
    public RequestInterceptor jwtRequestInterceptor() {

        return requestTemplate -> {

            Authentication authentication =
                    SecurityContextHolder.getContext()
                            .getAuthentication();

            if (authentication instanceof JwtAuthenticationToken jwt
                    && authentication.isAuthenticated()) {

                String token = jwt.getToken().getTokenValue();

                requestTemplate.header(
                        "Authorization",
                        "Bearer " + token
                );

                log.info("JWT propage dans la requete OpenFeign");
            }
        };
    }
}