package tn.arene.ms5.adapter.persistence;

import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import tn.arene.ms5.application.port.SimilarityStore;
import tn.arene.ms5.domain.SimilarityPolicy;
import tn.arene.ms5.domain.SimilarityReport;

@Repository
@Transactional
public class SimilarityStoreImpl implements SimilarityStore {

	private static final Logger log = LoggerFactory.getLogger(SimilarityStoreImpl.class);

	private final SimilarityReportJpaRepository reports;
	private final CodeEmbeddingJpaRepository embeddings;
	private final JdbcTemplate jdbc;

	public SimilarityStoreImpl(SimilarityReportJpaRepository reports, CodeEmbeddingJpaRepository embeddings,
			JdbcTemplate jdbc) {
		this.reports = reports;
		this.embeddings = embeddings;
		this.jdbc = jdbc;
	}

	@Override
	public SimilarityReport save(SimilarityReport report, double threshold) {
		return reports.save(SimilarityReportEntity.from(report, threshold)).toDomain();
	}

	@Override
	@Transactional(readOnly = true)
	public Optional<SimilarityReport> findLatest(UUID submissionId) {
		return reports.findFirstBySubmissionIdOrderByAnalyzedAtDesc(submissionId)
				.map(SimilarityReportEntity::toDomain);
	}

	@Override
	public void saveEmbedding(UUID submissionId, UUID challengeId, String chunkId, String sourcePath,
			String contentSha256, String modelVersion, double[] vector) {
		UUID id = UUID.randomUUID();
		String vectorText = serialize(vector);
		// write vector_text always; write pgvector column when available (Postgres+pgvector)
		try {
			jdbc.update("""
					INSERT INTO code_embeddings
					(id, submission_id, challenge_id, chunk_id, source_path, content_sha256, model_version, vector_text, vector, created_at)
					VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?::vector, now())
					ON CONFLICT (submission_id, chunk_id, model_version) DO UPDATE
					SET source_path=EXCLUDED.source_path, content_sha256=EXCLUDED.content_sha256,
					    vector_text=EXCLUDED.vector_text, vector=EXCLUDED.vector
					""",
					id, submissionId, challengeId, chunkId, sourcePath, contentSha256, modelVersion, vectorText,
					toPgVector(vector));
		} catch (Exception e) {
			// H2/dev fallback (no pgvector type / no ON CONFLICT support differences)
			log.debug("pgvector insert fallback for chunk {}: {}", chunkId, e.getMessage());
			CodeEmbeddingEntity entity = new CodeEmbeddingEntity();
			entity.setId(id);
			entity.setSubmissionId(submissionId);
			entity.setChallengeId(challengeId);
			entity.setChunkId(chunkId);
			entity.setSourcePath(sourcePath);
			entity.setContentSha256(contentSha256);
			entity.setModelVersion(modelVersion);
			entity.setVectorText(vectorText);
			embeddings.save(entity);
		}
	}

	@Override
	@Transactional(readOnly = true)
	public Map<UUID, Double> scoresForChallenge(UUID challengeId, UUID targetSubmission, double[] targetVector,
			String modelVersion, int topK) {
		// Prefer pgvector ANN (fast for large corpora). Fall back to in-memory scan.
		try {
			String sql = """
					SELECT submission_id, MAX(1 - (vector <=> ?::vector)) AS score
					FROM code_embeddings
					WHERE challenge_id = ? AND model_version = ? AND submission_id <> ? AND vector IS NOT NULL
					GROUP BY submission_id
					ORDER BY score DESC
					LIMIT ?
					""";
			List<Map.Entry<UUID, Double>> rows = jdbc.query(sql,
					(rs, i) -> Map.entry(UUID.fromString(rs.getString("submission_id")), rs.getDouble("score")),
					toPgVector(targetVector), challengeId, modelVersion, targetSubmission, topK);
			if (!rows.isEmpty()) {
				Map<UUID, Double> out = new LinkedHashMap<>();
				for (var r : rows) out.put(r.getKey(), r.getValue());
				return out;
			}
		} catch (Exception e) {
			log.debug("pgvector query fallback (scan Java): {}", e.getMessage());
		}
		// Fallback: in-memory cosine scan (H2 / dev)
		Map<UUID, Double> best = new HashMap<>();
		for (CodeEmbeddingEntity candidate : embeddings.findByChallengeIdAndModelVersionAndSubmissionIdNot(
				challengeId, modelVersion, targetSubmission)) {
			double score = SimilarityPolicy.cosine(targetVector, parse(candidate.getVectorText()));
			best.merge(candidate.getSubmissionId(), score, Math::max);
		}
		return best.entrySet().stream()
				.sorted(Map.Entry.<UUID, Double>comparingByValue().reversed())
				.limit(topK)
				.collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue, (a, b) -> a, LinkedHashMap::new));
	}

	@Override
	@Transactional(readOnly = true)
	public Map<UUID, Integer> exactHashMatches(UUID challengeId, UUID targetSubmission, Collection<String> hashes) {
		if (hashes == null || hashes.isEmpty()) return Map.of();
		// use a bounded IN query; hashes are already capped by ingestion
		String placeholders = hashes.stream().map(h -> "?").collect(Collectors.joining(","));
		String sql = "SELECT submission_id, COUNT(*) AS hits FROM code_embeddings " +
				"WHERE challenge_id = ? AND submission_id <> ? AND content_sha256 IN (" + placeholders + ") " +
				"GROUP BY submission_id ORDER BY hits DESC LIMIT 20";
		Object[] args = new Object[2 + hashes.size()];
		args[0] = challengeId;
		args[1] = targetSubmission;
		int i = 2;
		for (String h : hashes) args[i++] = h;
		List<Map.Entry<UUID, Integer>> rows = jdbc.query(sql,
				(rs, n) -> Map.entry(UUID.fromString(rs.getString("submission_id")), rs.getInt("hits")), args);
		Map<UUID, Integer> out = new LinkedHashMap<>();
		for (var r : rows) out.put(r.getKey(), r.getValue());
		return out;
	}

	@Override
	public void deleteEmbeddingsForSubmission(UUID submissionId, String modelVersion) {
		jdbc.update("DELETE FROM code_embeddings WHERE submission_id = ? AND model_version = ?",
				submissionId, modelVersion);
	}

	private static String serialize(double[] vector) {
		StringBuilder builder = new StringBuilder();
		for (int i = 0; i < vector.length; i++) {
			if (i > 0) builder.append(',');
			builder.append(vector[i]);
		}
		return builder.toString();
	}

	private static String toPgVector(double[] vector) {
		StringBuilder b = new StringBuilder("[");
		for (int i = 0; i < vector.length; i++) {
			if (i > 0) b.append(',');
			b.append(vector[i]);
		}
		return b.append(']').toString();
	}

	private static double[] parse(String text) {
		return Arrays.stream(text.split(",")).mapToDouble(Double::parseDouble).toArray();
	}
}
