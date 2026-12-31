package tn.arene.ms1challenges.client;

import feign.Response;
import feign.codec.ErrorDecoder;
import org.springframework.stereotype.Component;
import tn.arene.ms1challenges.exceptions.BadRequestException;
import tn.arene.ms1challenges.exceptions.RemoteServiceUnavailableException;
import tn.arene.ms1challenges.exceptions.ResourceNotFoundException;

@Component
public class FeignErrorDecoder implements ErrorDecoder {

    private final ErrorDecoder defaultDecoder = new Default();

    @Override
    public Exception decode(String methodKey, Response response) {
        int status = response.status();
        if (status == 404) {
            return new ResourceNotFoundException("Ressource introuvable auprès du service distant (" + methodKey + ")");
        }
        if (status == 400) {
            return new BadRequestException("Requête rejetée par le service distant (" + methodKey + ")");
        }
        if (status == 502 || status == 503 || status == 504) {
            return new RemoteServiceUnavailableException("Service distant indisponible (" + methodKey + ", HTTP " + status + ")");
        }
        return defaultDecoder.decode(methodKey, response);
    }
}
