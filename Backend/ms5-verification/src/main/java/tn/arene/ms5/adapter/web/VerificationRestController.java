package tn.arene.ms5.adapter.web;

import java.util.UUID;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import tn.arene.ms5.adapter.web.dto.SimilarityReportResponse;
import tn.arene.ms5.adapter.web.dto.SimilarityRequest;
import tn.arene.ms5.application.usecase.AnalyzeSimilarity;

/** API de similarité : détecte les soumissions identiques / très proches dans un même challenge. */
@RestController
public class VerificationRestController {

	private final AnalyzeSimilarity similarity;

	public VerificationRestController(AnalyzeSimilarity similarity) {
		this.similarity = similarity;
	}

	@Operation(summary = "Analyser la similarité d'une soumission vs les autres (pgvector)")
	@PostMapping(path = "/api/similarity/analyze", produces = MediaType.APPLICATION_JSON_VALUE)
	public SimilarityReportResponse analyze(@RequestBody SimilarityRequest request) {
		return SimilarityReportResponse.from(similarity.analyze(
				new AnalyzeSimilarity.Request(request.submissionId(), request.challengeId())));
	}

	@Operation(summary = "Rapport de similarité déjà calculé")
	@GetMapping(path = "/api/similarity/{submissionId}", produces = MediaType.APPLICATION_JSON_VALUE)
	public SimilarityReportResponse getSimilarity(@PathVariable UUID submissionId) {
		return SimilarityReportResponse.from(similarity.latest(submissionId));
	}
}
