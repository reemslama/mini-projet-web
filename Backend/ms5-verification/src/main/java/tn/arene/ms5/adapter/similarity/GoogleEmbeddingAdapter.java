package tn.arene.ms5.adapter.similarity;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tn.arene.ms5.application.port.EmbeddingPort;

/**
 * Embedding via Google Gemini API (gemini-embedding-001 / gemini-embedding-2).
 * Docs: https://ai.google.dev/gemini-api/docs/embeddings
 */
@Component
@ConditionalOnProperty(name = "ms5.similarity.embedder", havingValue = "google")
public class GoogleEmbeddingAdapter implements EmbeddingPort {

	private final RestClient client;
	private final String model;
	private final String modelVersion;
	private final int dim;
	private final String taskType;
	private final String apiKey;

	public GoogleEmbeddingAdapter(
			@Value("${ms5.similarity.google.api-key:}") String apiKey,
			@Value("${ms5.similarity.google.model:gemini-embedding-001}") String model,
			@Value("${ms5.similarity.google.base-url:https://generativelanguage.googleapis.com/v1beta}") String baseUrl,
			@Value("${ms5.similarity.model-version:gemini-embedding-001}") String modelVersion,
			@Value("${ms5.similarity.dim:768}") int dim,
			@Value("${ms5.similarity.google.task-type:RETRIEVAL_DOCUMENT}") String taskType) {
		this.apiKey = apiKey;
		this.model = model;
		this.modelVersion = modelVersion;
		this.dim = dim;
		this.taskType = taskType;
		this.client = RestClient.builder().baseUrl(baseUrl).build();
	}

	@Override
	public double[] embed(String text) {
		if (apiKey == null || apiKey.isBlank()) {
			throw new IllegalStateException("ms5.similarity.google.api-key est requis (embedder=google)");
		}
		// gemini-embedding-2: no taskType field; use task instruction in prompt for text-only tasks.
		// gemini-embedding-001: taskType is supported.
		String input = text;
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("model", "models/" + model);
		body.put("content", Map.of("parts", List.of(Map.of("text", input))));
		body.put("output_dimensionality", dim);
		if (!isEmbedding2()) {
			body.put("taskType", taskType);
		}

		@SuppressWarnings("unchecked")
		Map<String, Object> response = client.post()
				.uri("/models/{model}:embedContent", model)
				.header("x-goog-api-key", apiKey)
				.contentType(MediaType.APPLICATION_JSON)
				.body(body)
				.retrieve()
				.body(Map.class);

		return extract(response);
	}

	private boolean isEmbedding2() {
		return model != null && model.startsWith("gemini-embedding-2");
	}

	@SuppressWarnings("unchecked")
	private double[] extract(Map<String, Object> response) {
		if (response == null) throw new IllegalStateException("Réponse embedding Google vide");
		Object embedding = response.get("embedding");
		if (!(embedding instanceof Map<?, ?> emb)) {
			throw new IllegalStateException("Format de réponse Google inattendu: " + response.keySet());
		}
		Object values = emb.get("values");
		if (!(values instanceof List<?> list)) {
			throw new IllegalStateException("Embedding Google sans 'values'");
		}
		double[] out = new double[list.size()];
		for (int i = 0; i < list.size(); i++) {
			out[i] = ((Number) list.get(i)).doubleValue();
		}
		// gemini-embedding-2 auto-normalizes truncated dims; gemini-embedding-001 needs manual norm for non-3072.
		if (!isEmbedding2() && out.length != 3072) {
			normalize(out);
		}
		return out;
	}

	static void normalize(double[] v) {
		double norm = 0;
		for (double x : v) norm += x * x;
		norm = Math.sqrt(norm);
		if (norm == 0) return;
		for (int i = 0; i < v.length; i++) v[i] /= norm;
	}

	@Override
	public String modelVersion() {
		return modelVersion;
	}
}
