import { http } from "../../core/api/http";
import type { components } from "./api.types";

export type SubmissionStatus = components["schemas"]["SubmissionStatus"];
export type SubmissionCreate = components["schemas"]["SubmissionCreate"];
export type Submission = components["schemas"]["Submission"];
export type Verdict = components["schemas"]["Verdict"];
export type VerdictResult = NonNullable<components["schemas"]["Verdict"]["result"]>;

export type SubmitParams = {
  commitSha?: string;
  deadline?: string;
};

const base = "/ms3/api/submissions";

export const submissionsApi = {
  create(body: SubmissionCreate) {
    return http.post<Submission>(base, body);
  },
  list(challengeId: string, status?: SubmissionStatus) {
    return http.get<Submission[]>(base, { query: { challengeId, status } });
  },
  get(id: string) {
    return http.get<Submission>(`${base}/${encodeURIComponent(id)}`);
  },
  submit(id: string, params: SubmitParams = {}) {
    return http.post<Submission>(`${base}/${encodeURIComponent(id)}/submit`, undefined, {
      query: { commitSha: params.commitSha, deadline: params.deadline },
    });
  },
  getVerdict(id: string) {
    return http.get<Verdict>(`${base}/${encodeURIComponent(id)}/verdict`);
  },
  saveVerdict(id: string, verdict: Verdict) {
    return http.put<Verdict>(`${base}/${encodeURIComponent(id)}/verdict`, verdict);
  },
  closeForChallenge(challengeId: string) {
    return http.post<string>(`${base}/challenge/${encodeURIComponent(challengeId)}/close`);
  },
};
