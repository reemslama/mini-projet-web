package tn.arene.ms5.adapter.similarity;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tn.arene.ms5.application.port.EmbeddingPort;

/**
 * Embedding via un endpoint HTTP (Ollama /api/embeddings ou OpenAI-compatible /v1/embeddings).
 * Activé quand ms5.similarity.embedder=http.
 */
@Component
@ConditionalOnProperty(name = "ms5.similarity.embedder", havingValue = "http")
public class HttpEmbeddingAdapter implements EmbeddingPort {

	private final RestClient client;
	private final String model;
	private final String modelVersion;
	private final int dim;

	public HttpEmbeddingAdapter(
			@Value("${ms5.similarity.http.url:http://localhost:11434/api/embeddings}") String url,
			@Value("${ms5.similarity.http.model:nomic-embed-text}") String model,
			@Value("${ms5.similarity.model-version:nomic-embed-text-v1}") String modelVersion,
			@Value("${ms5.similarity.dim:768}") int dim) {
		this.client = RestClient.builder().baseUrl(url).build();
		this.model = model;
		this.modelVersion = modelVersion;
		this.dim = dim;
	}

	@Override
	public double[] embed(String text) {
		// Ollama shape: {"model":"...","prompt":"..."} -> {"embedding":[...]}
		// OpenAI shape: {"model":"...","input":"..."} -> {"data":[{"embedding":[...]}]}
		Map<?, ?> response = client.post()
				.contentType(MediaType.APPLICATION_JSON)
				.body(Map.of("model", model, "prompt", text, "input", text))
				.retrieve()
				.body(Map.class);
		double[] vector = extract(response);
		if (vector.length != dim) {
			// tolerate model dim mismatch by trimming/padding to configured dim
			double[] adjusted = new double[dim];
			System.arraycopy(vector, 0, adjusted, 0, Math.min(dim, vector.length));
			return adjusted;
		}
		return vector;
	}

	@SuppressWarnings("unchecked")
	private static double[] extract(Map<?, ?> response) {
		if (response == null) throw new IllegalStateException("Réponse embedding vide");
		Object direct = response.get("embedding");
		if (direct instanceof List<?> list) return toArray(list);
		Object data = response.get("data");
		if (data instanceof List<?> items && !items.isEmpty() && items.get(0) instanceof Map<?, ?> first) {
			Object emb = first.get("embedding");
			if (emb instanceof List<?> list) return toArray(list);
		}
		throw new IllegalStateException("Format de réponse embedding non reconnu: " + response.keySet());
	}

	private static double[] toArray(List<?> list) {
		double[] out = new double[list.size()];
		for (int i = 0; i < list.size(); i++) {
			out[i] = ((Number) list.get(i)).doubleValue();
		}
		return out;
	}

	@Override
	public String modelVersion() {
		return modelVersion;
	}
}
