package tn.arene.soumission.client;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.Collections;

import org.junit.jupiter.api.Test;

import feign.Request;
import feign.Response;
import tn.arene.soumission.exceptions.RemoteBadGatewayException;
import tn.arene.soumission.exceptions.RemoteServiceUnavailableException;
import tn.arene.soumission.exceptions.ResourceNotFoundException;

class FeignErrorDecoderTest {

    private final FeignErrorDecoder decoder = new FeignErrorDecoder();

    private Response response(int status) {
        Request req = Request.create(Request.HttpMethod.GET, "/api/challenges/1", Collections.emptyMap(), null, StandardCharsets.UTF_8, null);
        return Response.builder().status(status).reason("err").request(req).headers(Collections.emptyMap()).build();
    }

    @Test
    void decodes404ToResourceNotFound() {
        assertThat(decoder.decode("ChallengeClient#findById(UUID)", response(404)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void decodes502ToRemoteBadGateway() {
        assertThat(decoder.decode("ChallengeClient#findById(UUID)", response(502)))
                .isInstanceOf(RemoteBadGatewayException.class);
    }

    @Test
    void decodes503ToRemoteServiceUnavailable() {
        assertThat(decoder.decode("ChallengeClient#findById(UUID)", response(503)))
                .isInstanceOf(RemoteServiceUnavailableException.class);
    }
}
