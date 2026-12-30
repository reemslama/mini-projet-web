import { http } from "../../core/api/http";
import type { components, paths } from "./api.types";

export type SimilarityReport = components["schemas"]["SimilarityReport"];
export type SimilarityAnalysisRequest =
  paths["/api/similarity/analyze"]["post"]["requestBody"]["content"]["application/json"];

const base = "/ms5/api";

export const verificationApi = {
  analyzeSimilarity(body: SimilarityAnalysisRequest) {
    return http.post<SimilarityReport>(`${base}/similarity/analyze`, body);
  },
  getSimilarity(submissionId: string) {
    return http.get<SimilarityReport>(`${base}/similarity/${encodeURIComponent(submissionId)}`);
  },
};
