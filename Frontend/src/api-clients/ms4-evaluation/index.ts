import { http } from "../../core/api/http";
import type { components } from "./api.types";

export type ExpertCreate = components["schemas"]["ExpertCreate"];
export type Expert = components["schemas"]["Expert"];
export type RubricCriterion = components["schemas"]["RubricCriterion"];
export type RubricCriterionInput = components["schemas"]["RubricCriterionInput"];
export type RubricCreate = components["schemas"]["RubricCreate"];
export type Rubric = components["schemas"]["Rubric"];
export type Score = components["schemas"]["Score"];
export type EvaluationCreate = components["schemas"]["EvaluationCreate"];
export type EvaluationUpdate = components["schemas"]["EvaluationUpdate"];
export type Evaluation = components["schemas"]["Evaluation"];
export type LeaderboardEntry = components["schemas"]["LeaderboardEntry"];
export type Winner = components["schemas"]["Winner"];
export type SubmissionDTO = components["schemas"]["SubmissionDTO"];
export type ChallengeDTO = components["schemas"]["ChallengeDTO"];

export type EvaluationDetails = {
  evaluation: Evaluation;
  submission: SubmissionDTO;
  challenge: ChallengeDTO;
};

const base = "/ms4";

export const evaluationApi = {
  listExperts() {
    return http.get<Expert[]>(`${base}/experts/getAll`);
  },
  createExpert(body: ExpertCreate) {
    return http.post<Expert>(`${base}/experts/add`, body);
  },
  getExpert(id: string) {
    return http.get<Expert>(`${base}/experts/${encodeURIComponent(id)}`);
  },
  updateExpert(id: string, body: ExpertCreate) {
    return http.put<Expert>(`${base}/experts/update/${encodeURIComponent(id)}`, body);
  },
  deleteExpert(id: string) {
    return http.delete<void>(`${base}/experts/delete/${encodeURIComponent(id)}`);
  },
  createRubric(body: RubricCreate) {
    return http.post<Rubric>(`${base}/evaluations/rubrics`, body);
  },
  listRubrics(challengeId: string) {
    return http.get<Rubric[]>(`${base}/evaluations/rubrics`, { query: { challengeId } });
  },
  listEvaluations() {
    return http.get<Evaluation[]>(`${base}/evaluations`);
  },
  createEvaluation(body: EvaluationCreate) {
    return http.post<Evaluation>(`${base}/evaluations`, body);
  },
  getEvaluation(id: string) {
    return http.get<Evaluation>(`${base}/evaluations/${encodeURIComponent(id)}`);
  },
  updateEvaluation(id: string, body: EvaluationUpdate) {
    return http.put<Evaluation>(`${base}/evaluations/${encodeURIComponent(id)}`, body);
  },
  deleteEvaluation(id: string) {
    return http.delete<void>(`${base}/evaluations/${encodeURIComponent(id)}`);
  },
  evaluationDetails(id: string) {
    return http.get<EvaluationDetails>(`${base}/evaluations/${encodeURIComponent(id)}/details`);
  },
  leaderboard(challengeId: string) {
    return http.get<LeaderboardEntry[]>(
      `${base}/evaluations/leaderboard/${encodeURIComponent(challengeId)}`,
    );
  },
  declareWinners(challengeId: string) {
    return http.post<Winner[]>(`${base}/evaluations/winners/${encodeURIComponent(challengeId)}`);
  },
  getWinners(challengeId: string) {
    return http.get<Winner[]>(`${base}/evaluations/winners/${encodeURIComponent(challengeId)}`);
  },
};
