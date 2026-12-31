package tn.arene.soumission.client;

import feign.Response;
import feign.codec.ErrorDecoder;
import org.springframework.stereotype.Component;
import tn.arene.soumission.exceptions.RemoteBadGatewayException;
import tn.arene.soumission.exceptions.RemoteServiceUnavailableException;
import tn.arene.soumission.exceptions.ResourceNotFoundException;

/**
 * Décodeur d'erreurs Feign personnalisé (Bonus atelier) :
 * transforme les codes HTTP distants en exceptions métier MS3.
 */
@Component
public class FeignErrorDecoder implements ErrorDecoder {

    private final ErrorDecoder defaultDecoder = new Default();

    @Override
    public Exception decode(String methodKey, Response response) {
        int status = response.status();
        String target = methodKey == null ? "service distant" : methodKey;
        return switch (status) {
            case 404 -> new ResourceNotFoundException("Ressource distante introuvable via " + target);
            case 502, 504 -> new RemoteBadGatewayException("Réponse invalide (502) depuis " + target);
            case 503 -> new RemoteServiceUnavailableException("Service distant indisponible (503) pour " + target);
            default -> defaultDecoder.decode(methodKey, response);
        };
    }
}
