package tn.arene.ms5.adapter.integration;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.time.LocalDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.ObjectMapper;

import tn.arene.ms5.application.ManualOverrideException;
import tn.arene.ms5.application.port.VerdictPublisher.VerdictPublication;
import tn.arene.ms5.domain.VerdictResult;

/** Le client MS3 parle le contrat gelé et reste idempotent. */
class RestClientVerdictPublisherTest {

	private static final UUID SUBMISSION = UUID.fromString("33333333-3333-3333-3333-333333333333");

	private VerdictPublication publication() {
		return new VerdictPublication(SUBMISSION, VerdictResult.PASS, 3, 0, 3, 0.83,
				"http://localhost:8088/ms5/api/verifications/1/logs", LocalDateTime.of(2026, 11, 29, 10, 0));
	}

	private MockRestServiceServer server(RestClient.Builder builder) {
		return MockRestServiceServer.bindTo(builder).build();
	}

	private RestClientVerdictPublisher publisher(RestClient.Builder builder) {
		return new RestClientVerdictPublisher(builder.build(), "0,0", new ObjectMapper());
	}

	@Test
	void putsContractPayloadAfter404() {
		RestClient.Builder builder = RestClient.builder().baseUrl("http://ms3");
		MockRestServiceServer server = server(builder);
		server.expect(requestTo("http://ms3/api/submissions/" + SUBMISSION + "/verdict"))
				.andExpect(method(HttpMethod.GET))
				.andRespond(withStatus(org.springframework.http.HttpStatus.NOT_FOUND)
						.contentType(MediaType.APPLICATION_JSON).body("{}"));
		server.expect(requestTo("http://ms3/api/submissions/" + SUBMISSION + "/verdict"))
				.andExpect(method(HttpMethod.PUT))
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(content().json("""
						{"submissionId":"33333333-3333-3333-3333-333333333333","result":"PASS",
						 "passed":3,"failed":0,"total":3,"coverage":0.83,
						 "logsUrl":"http://localhost:8088/ms5/api/verifications/1/logs"}
						"""))
				.andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

		publisher(builder).publish(publication());
		server.verify();
	}

	@Test
	void skipsPutWhenVerdictAlreadyPresent() {
		RestClient.Builder builder = RestClient.builder().baseUrl("http://ms3");
		MockRestServiceServer server = server(builder);
		server.expect(requestTo("http://ms3/api/submissions/" + SUBMISSION + "/verdict"))
				.andRespond(withSuccess("""
						{"submissionId":"33333333-3333-3333-3333-333333333333","result":"PASS",
						 "passed":3,"failed":0,"total":3,"coverage":0.83,
						 "logsUrl":"http://localhost:8088/ms5/api/verifications/1/logs"}
						""", MediaType.APPLICATION_JSON));

		publisher(builder).publish(publication());
		server.verify();
	}

	@Test
	void keepsGatewayPathPrefixInBaseUrl() {
		RestClient.Builder builder = RestClient.builder().baseUrl("http://gateway/ms3");
		MockRestServiceServer server = server(builder);
		String url = "http://gateway/ms3/api/submissions/" + SUBMISSION + "/verdict";
		server.expect(requestTo(url))
				.andExpect(method(HttpMethod.GET))
				.andRespond(withStatus(org.springframework.http.HttpStatus.NOT_FOUND)
						.contentType(MediaType.APPLICATION_JSON).body("{}"));
		server.expect(requestTo(url))
				.andExpect(method(HttpMethod.PUT))
				.andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

		publisher(builder).publish(publication());
		server.verify();
	}

	@Test
	void refusesToOverwriteManualVerdict() {
		RestClient.Builder builder = RestClient.builder().baseUrl("http://ms3");
		MockRestServiceServer server = server(builder);
		server.expect(requestTo("http://ms3/api/submissions/" + SUBMISSION + "/verdict"))
				.andRespond(withSuccess("""
						{"submissionId":"33333333-3333-3333-3333-333333333333","result":"FAIL",
						 "passed":0,"failed":3,"total":3,"coverage":0.0,"logsUrl":"manual"}
						""", MediaType.APPLICATION_JSON));

		assertThatThrownBy(() -> publisher(builder).publish(publication()))
				.isInstanceOf(ManualOverrideException.class);
		server.verify();
	}
}
