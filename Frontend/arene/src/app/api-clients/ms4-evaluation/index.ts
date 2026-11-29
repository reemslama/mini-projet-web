import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { toHttpParams } from '@/core/api/query';
import { API_BASE_URL } from '@/core/config/environment';

import type { components, paths } from './api.types';

export type ExpertCreate = components['schemas']['ExpertCreate'];
export type Expert = components['schemas']['Expert'];
export type Jury = components['schemas']['Jury'];
export type RubricCreate = components['schemas']['RubricCreate'];
export type Rubric = components['schemas']['Rubric'];
export type EvaluationCreate = components['schemas']['EvaluationCreate'];
export type Evaluation = components['schemas']['Evaluation'];
export type LeaderboardEntry = components['schemas']['LeaderboardEntry'];
export type Winner = components['schemas']['Winner'];

export type JuryAssignment =
  paths['/api/challenges/{challengeId}/jury']['post']['requestBody']['content']['application/json'];

@Injectable({ providedIn: 'root' })
export class EvaluationApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/ms4/api`;

  createExpert(body: ExpertCreate): Observable<Expert> {
    return this.http.post<Expert>(`${this.apiUrl}/experts`, body);
  }

  assignJury(challengeId: string, expertIds: string[]): Observable<Jury> {
    const body: JuryAssignment = { expertIds };
    return this.http.post<Jury>(
      `${this.apiUrl}/challenges/${encodeURIComponent(challengeId)}/jury`,
      body,
    );
  }

  getJury(challengeId: string): Observable<Jury> {
    return this.http.get<Jury>(`${this.apiUrl}/challenges/${encodeURIComponent(challengeId)}/jury`);
  }

  createRubric(body: RubricCreate): Observable<Rubric> {
    return this.http.post<Rubric>(`${this.apiUrl}/rubrics`, body);
  }

  listRubrics(challengeId: string): Observable<Rubric[]> {
    return this.http.get<Rubric[]>(`${this.apiUrl}/rubrics`, {
      params: toHttpParams({ challengeId }),
    });
  }

  createEvaluation(body: EvaluationCreate): Observable<Evaluation> {
    return this.http.post<Evaluation>(`${this.apiUrl}/evaluations`, body);
  }

  leaderboard(challengeId: string): Observable<LeaderboardEntry[]> {
    return this.http.get<LeaderboardEntry[]>(
      `${this.apiUrl}/challenges/${encodeURIComponent(challengeId)}/leaderboard`,
    );
  }

  declareWinners(challengeId: string): Observable<Winner[]> {
    return this.http.post<Winner[]>(
      `${this.apiUrl}/challenges/${encodeURIComponent(challengeId)}/declare-winners`,
      null,
    );
  }
}
