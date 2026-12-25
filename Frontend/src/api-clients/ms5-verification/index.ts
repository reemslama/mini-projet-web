import { http } from "../../core/api/http";
import type { components, paths } from "./api.types";

export type VerificationRequest = components["schemas"]["VerificationRequest"];
export type Verification = components["schemas"]["Verification"];
export type VerificationStatus = NonNullable<components["schemas"]["Verification"]["status"]>;
export type SimilarityReport = components["schemas"]["SimilarityReport"];

export type SimilarityAnalysisRequest =
  paths["/api/similarity/analyze"]["post"]["requestBody"]["content"]["application/json"];
export type SubmissionSummary =
  paths["/api/ai/summarize/{submissionId}"]["post"]["responses"][200]["content"]["application/json"];

const base = "/ms5/api";

export const verificationApi = {
  start(body: VerificationRequest) {
    return http.post<Verification>(`${base}/verifications`, body);
  },
  get(id: string) {
    return http.get<Verification>(`${base}/verifications/${encodeURIComponent(id)}`);
  },
  logs(id: string) {
    return http.get<string>(`${base}/verifications/${encodeURIComponent(id)}/logs`);
  },
  analyzeSimilarity(body: SimilarityAnalysisRequest) {
    return http.post<SimilarityReport>(`${base}/similarity/analyze`, body);
  },
  getSimilarity(submissionId: string) {
    return http.get<SimilarityReport>(`${base}/similarity/${encodeURIComponent(submissionId)}`);
  },
  summarize(submissionId: string) {
    return http.post<SubmissionSummary>(`${base}/ai/summarize/${encodeURIComponent(submissionId)}`);
  },
};
