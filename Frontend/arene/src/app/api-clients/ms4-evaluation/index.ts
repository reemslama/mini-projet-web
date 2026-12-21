import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { toHttpParams } from '@/core/api/query';
import { API_BASE_URL } from '@/core/config/environment';

import type { components } from './api.types';

export type ExpertCreate = components['schemas']['ExpertCreate'];
export type Expert = components['schemas']['Expert'];
export type RubricCriterion = components['schemas']['RubricCriterion'];
export type RubricCriterionInput = components['schemas']['RubricCriterionInput'];
export type RubricCreate = components['schemas']['RubricCreate'];
export type Rubric = components['schemas']['Rubric'];
export type Score = components['schemas']['Score'];
export type EvaluationCreate = components['schemas']['EvaluationCreate'];
export type EvaluationUpdate = components['schemas']['EvaluationUpdate'];
export type Evaluation = components['schemas']['Evaluation'];
export type LeaderboardEntry = components['schemas']['LeaderboardEntry'];
export type Winner = components['schemas']['Winner'];
export type SubmissionDTO = components['schemas']['SubmissionDTO'];
export type ChallengeDTO = components['schemas']['ChallengeDTO'];

export type EvaluationDetails = {
  evaluation: Evaluation;
  submission: SubmissionDTO;
  challenge: ChallengeDTO;
};

@Injectable({ providedIn: 'root' })
export class EvaluationApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/ms4`;

  // ---- Experts ----

  listExperts(): Observable<Expert[]> {
    return this.http.get<Expert[]>(`${this.baseUrl}/experts/getAll`);
  }

  createExpert(body: ExpertCreate): Observable<Expert> {
    return this.http.post<Expert>(`${this.baseUrl}/experts/add`, body);
  }

  getExpert(id: string): Observable<Expert> {
    return this.http.get<Expert>(`${this.baseUrl}/experts/${encodeURIComponent(id)}`);
  }

  updateExpert(id: string, body: ExpertCreate): Observable<Expert> {
    return this.http.put<Expert>(`${this.baseUrl}/experts/update/${encodeURIComponent(id)}`, body);
  }

  deleteExpert(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/experts/delete/${encodeURIComponent(id)}`);
  }

  // ---- Rubrics ----

  createRubric(body: RubricCreate): Observable<Rubric> {
    return this.http.post<Rubric>(`${this.baseUrl}/evaluations/rubrics`, body);
  }

  listRubrics(challengeId: string): Observable<Rubric[]> {
    return this.http.get<Rubric[]>(`${this.baseUrl}/evaluations/rubrics`, {
      params: toHttpParams({ challengeId }),
    });
  }

  // ---- Evaluations ----

  listEvaluations(): Observable<Evaluation[]> {
    return this.http.get<Evaluation[]>(`${this.baseUrl}/evaluations`);
  }

  createEvaluation(body: EvaluationCreate): Observable<Evaluation> {
    return this.http.post<Evaluation>(`${this.baseUrl}/evaluations`, body);
  }

  getEvaluation(id: string): Observable<Evaluation> {
    return this.http.get<Evaluation>(`${this.baseUrl}/evaluations/${encodeURIComponent(id)}`);
  }

  updateEvaluation(id: string, body: EvaluationUpdate): Observable<Evaluation> {
    return this.http.put<Evaluation>(`${this.baseUrl}/evaluations/${encodeURIComponent(id)}`, body);
  }

  deleteEvaluation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/evaluations/${encodeURIComponent(id)}`);
  }

  evaluationDetails(id: string): Observable<EvaluationDetails> {
    return this.http.get<EvaluationDetails>(
      `${this.baseUrl}/evaluations/${encodeURIComponent(id)}/details`,
    );
  }

  // ---- Leaderboard / winners ----

  leaderboard(challengeId: string): Observable<LeaderboardEntry[]> {
    return this.http.get<LeaderboardEntry[]>(
      `${this.baseUrl}/evaluations/leaderboard/${encodeURIComponent(challengeId)}`,
    );
  }

  declareWinners(challengeId: string): Observable<Winner[]> {
    return this.http.post<Winner[]>(
      `${this.baseUrl}/evaluations/winners/${encodeURIComponent(challengeId)}`,
      null,
    );
  }

  getWinners(challengeId: string): Observable<Winner[]> {
    return this.http.get<Winner[]>(
      `${this.baseUrl}/evaluations/winners/${encodeURIComponent(challengeId)}`,
    );
  }
}
