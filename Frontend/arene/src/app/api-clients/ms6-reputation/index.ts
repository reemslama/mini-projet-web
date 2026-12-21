import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { toHttpParams } from '@/core/api/query';
import { API_BASE_URL } from '@/core/config/environment';

import type { components } from './api.types';

export type ReputationProfile = components['schemas']['ReputationProfile'];
export type Badge = components['schemas']['Badge'];
export type RankingEntry = components['schemas']['RankingEntry'];
export type ReputationEvent = components['schemas']['ReputationEvent'];

export type RankingParams = {
  skill?: string;
  page?: number;
  size?: number;
};

@Injectable({ providedIn: 'root' })
export class ReputationApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/ms6/api`;

  profile(id: string): Observable<ReputationProfile> {
    return this.http.get<ReputationProfile>(
      `${this.baseUrl}/developers/${encodeURIComponent(id)}/reputation`,
    );
  }

  badges(id: string): Observable<Badge[]> {
    return this.http.get<Badge[]>(`${this.baseUrl}/developers/${encodeURIComponent(id)}/badges`);
  }

  rankings(params: RankingParams = {}): Observable<RankingEntry[]> {
    return this.http.get<RankingEntry[]>(`${this.baseUrl}/rankings`, {
      params: toHttpParams({ skill: params.skill, page: params.page, size: params.size }),
    });
  }

  recordEvent(body: ReputationEvent): Observable<{ status: string }> {
    return this.http.post<{ status: string }>(`${this.baseUrl}/reputation/events`, body);
  }
}
