import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';

import { toHttpParams } from '@/core/api/query';
import { API_BASE_URL } from '@/core/config/environment';
import type { Page } from '@/core/models/arena.models';

import type { components, paths } from './api.types';

export type ChallengeStatus = components['schemas']['ChallengeStatus'];
export type ChallengeCreate = components['schemas']['ChallengeCreate'];
export type Challenge = components['schemas']['Challenge'];
export type AcceptanceCriterion = components['schemas']['AcceptanceCriterion'];
export type Prize = components['schemas']['Prize'];
export type ChallengePage = Page<Challenge>;

export type ChallengeListParams = {
  tag?: string;
  status?: ChallengeStatus;
  minPrize?: number;
  page?: number;
  size?: number;
};

type ChallengeListResponse = paths['/api/challenges']['get']['responses'][200]['content']['application/json'];

@Injectable({ providedIn: 'root' })
export class ChallengesApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/ms1/api/challenges`;

  list(params: ChallengeListParams = {}): Observable<ChallengePage> {
    return this.http
      .get<ChallengeListResponse>(this.baseUrl, {
        params: toHttpParams({
          tag: params.tag,
          status: params.status,
          minPrize: params.minPrize,
          page: params.page,
          size: params.size,
        }),
      })
      .pipe(
        map((response) => ({
          content: response.content ?? [],
          totalElements: response.totalElements ?? 0,
          totalPages: response.totalPages ?? 0,
          number: response.number ?? 0,
          size: response.size ?? params.size ?? 20,
        })),
      );
  }

  get(id: string): Observable<Challenge> {
    return this.http.get<Challenge>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  create(body: ChallengeCreate): Observable<Challenge> {
    return this.http.post<Challenge>(this.baseUrl, body);
  }

  update(id: string, body: ChallengeCreate): Observable<Challenge> {
    return this.http.put<Challenge>(`${this.baseUrl}/${encodeURIComponent(id)}`, body);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  publish(id: string): Observable<Challenge> {
    return this.http.post<Challenge>(`${this.baseUrl}/${encodeURIComponent(id)}/publish`, null);
  }

  setStatus(id: string, status: ChallengeStatus): Observable<Challenge> {
    return this.http.patch<Challenge>(`${this.baseUrl}/${encodeURIComponent(id)}/status`, null, {
      params: toHttpParams({ status }),
    });
  }

  criteria(id: string): Observable<AcceptanceCriterion[]> {
    return this.http.get<AcceptanceCriterion[]>(`${this.baseUrl}/${encodeURIComponent(id)}/acceptance-criteria`);
  }

  setCriteria(id: string, criteria: AcceptanceCriterion[]): Observable<AcceptanceCriterion[]> {
    return this.http.put<AcceptanceCriterion[]>(
      `${this.baseUrl}/${encodeURIComponent(id)}/acceptance-criteria`,
      criteria,
    );
  }

  prizes(id: string): Observable<Prize[]> {
    return this.http.get<Prize[]>(`${this.baseUrl}/${encodeURIComponent(id)}/prizes`);
  }

  setPrizes(id: string, prizes: Prize[]): Observable<Prize[]> {
    return this.http.put<Prize[]>(`${this.baseUrl}/${encodeURIComponent(id)}/prizes`, prizes);
  }
}
