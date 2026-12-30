package tn.arene.ms5.application.usecase;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import tn.arene.ms5.adapter.messaging.SimilarityEventProducer;
import tn.arene.ms5.application.NotFoundException;
import tn.arene.ms5.application.port.EmbeddingPort;
import tn.arene.ms5.application.port.RepoSourcePort;
import tn.arene.ms5.application.port.SimilarityStore;
import tn.arene.ms5.application.port.SubmissionGateway;
import tn.arene.ms5.domain.SimilarityMatch;
import tn.arene.ms5.domain.SimilarityPolicy;
import tn.arene.ms5.domain.SimilarityReport;

/**
 * Compare une soumission aux autres du même challenge.
 * Pipeline : clone repo@commit -> chunk -> hash exact + embedding -> pgvector top-K -> rapport.
 * Ne fait jamais de diff repo-vs-repo complet.
 */
@Service
public class AnalyzeSimilarity {

	private static final Logger log = LoggerFactory.getLogger(AnalyzeSimilarity.class);

	public record Request(UUID submissionId, UUID challengeId) {
	}

	private final SubmissionGateway submissions;
	private final RepoSourcePort repoSource;
	private final SimilarityStore store;
	private final EmbeddingPort embedder;
	private final SimilarityEventProducer eventProducer;
	private final double threshold;
	private final int topK;

	public AnalyzeSimilarity(SubmissionGateway submissions, RepoSourcePort repoSource, SimilarityStore store,
			EmbeddingPort embedder, SimilarityEventProducer eventProducer,
			@Value("${ms5.similarity.threshold:0.85}") double threshold,
			@Value("${ms5.similarity.top-k:10}") int topK) {
		this.submissions = submissions;
		this.repoSource = repoSource;
		this.store = store;
		this.embedder = embedder;
		this.eventProducer = eventProducer;
		this.threshold = threshold;
		this.topK = topK;
	}

	public SimilarityReport analyze(Request request) {
		if (request.submissionId() == null) {
			throw new IllegalArgumentException("submissionId est obligatoire");
		}
		SubmissionGateway.Snapshot snapshot = submissions.find(request.submissionId())
				.orElseThrow(() -> new NotFoundException("Soumission introuvable : " + request.submissionId()));
		UUID challengeId = request.challengeId() != null ? request.challengeId() : snapshot.challengeId();
		if (challengeId == null) {
			throw new IllegalArgumentException("challengeId est obligatoire (absent de la requête et de MS3)");
		}

		String modelVersion = embedder.modelVersion();
		store.deleteEmbeddingsForSubmission(request.submissionId(), modelVersion);

		List<RepoSourcePort.Chunk> chunks = repoSource.fetchChunks(
				snapshot.repoUrl(), snapshot.commitSha(), snapshot.branch());
		if (chunks.isEmpty()) {
			throw new IllegalArgumentException("Aucun code source analysable trouvé dans le dépôt");
		}

		// One pass: embed -> store -> query nearest neighbors. Keeps memory bounded (no all-vectors list).
		Set<String> hashes = new LinkedHashSet<>();
		Map<UUID, Double> bestScores = new LinkedHashMap<>();
		for (RepoSourcePort.Chunk chunk : chunks) {
			hashes.add(chunk.contentSha256());
			double[] vector = embedder.embed(chunk.content());
			store.saveEmbedding(request.submissionId(), challengeId, chunk.chunkId(),
					chunk.sourcePath(), chunk.contentSha256(), modelVersion, vector);
			Map<UUID, Double> scores = store.scoresForChallenge(challengeId, request.submissionId(), vector,
					modelVersion, topK);
			scores.forEach((other, score) -> bestScores.merge(other, score, Math::max));
		}

		// Exact normalized-hash matches (identical copy signal).
		Map<UUID, Integer> exactHits = store.exactHashMatches(challengeId, request.submissionId(), hashes);
		for (var e : exactHits.entrySet()) {
			double ratio = Math.min(1.0, (double) e.getValue() / Math.max(1, chunks.size()));
			double boosted = ratio >= 0.8 ? 1.0 : Math.max(0.90, ratio);
			bestScores.merge(e.getKey(), boosted, Math::max);
		}

		List<SimilarityMatch> matches = SimilarityPolicy.topK(bestScores, topK);
		SimilarityReport report = SimilarityReport.of(request.submissionId(), challengeId, matches, threshold,
				modelVersion);
		store.save(report, threshold);
		eventProducer.publishFlagged(report);
		log.info("similarity submission={} challenge={} chunks={} matches={} max={} flagged={}",
				request.submissionId(), challengeId, chunks.size(), matches.size(), report.getMaxSimilarity(),
				report.isFlagged());
		return report;
	}

	public SimilarityReport latest(UUID submissionId) {
		return store.findLatest(submissionId)
				.orElseThrow(() -> new NotFoundException(
						"Aucun rapport de similarité pour cette soumission : " + submissionId));
	}
}
