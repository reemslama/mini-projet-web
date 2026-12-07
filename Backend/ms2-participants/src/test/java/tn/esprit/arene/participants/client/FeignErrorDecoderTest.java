package tn.esprit.arene.participants.client;

import feign.Request;
import feign.Response;
import org.junit.jupiter.api.Test;
import tn.esprit.arene.participants.exception.RemoteBadGatewayException;
import tn.esprit.arene.participants.exception.RemoteResourceNotFoundException;
import tn.esprit.arene.participants.exception.RemoteServiceUnavailableException;

import java.nio.charset.StandardCharsets;
import java.util.Collections;

import static org.assertj.core.api.Assertions.assertThat;

class FeignErrorDecoderTest {

    private final FeignErrorDecoder decoder = new FeignErrorDecoder();

    private Response response(int status) {
        Request req = Request.create(Request.HttpMethod.GET, "/api/challenges/1", Collections.emptyMap(), null, StandardCharsets.UTF_8, null);
        return Response.builder().status(status).reason("err").request(req).headers(Collections.emptyMap()).build();
    }

    @Test
    void decodes404ToRemoteResourceNotFoundException() {
        Exception ex = decoder.decode("ChallengeClient#findById(UUID)", response(404));
        assertThat(ex).isInstanceOf(RemoteResourceNotFoundException.class);
    }

    @Test
    void decodes502ToRemoteBadGatewayException() {
        Exception ex = decoder.decode("ChallengeClient#findById(UUID)", response(502));
        assertThat(ex).isInstanceOf(RemoteBadGatewayException.class);
    }

    @Test
    void decodes503ToRemoteServiceUnavailableException() {
        Exception ex = decoder.decode("ChallengeClient#findById(UUID)", response(503));
        assertThat(ex).isInstanceOf(RemoteServiceUnavailableException.class);
    }
}
