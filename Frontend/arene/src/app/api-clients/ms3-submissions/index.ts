import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { toHttpParams } from '@/core/api/query';
import { API_BASE_URL } from '@/core/config/environment';

import type { components } from './api.types';

export type SubmissionStatus = components['schemas']['SubmissionStatus'];
export type SubmissionCreate = components['schemas']['SubmissionCreate'];
export type Submission = components['schemas']['Submission'];
export type Verdict = components['schemas']['Verdict'];
export type VerdictResult = NonNullable<components['schemas']['Verdict']['result']>;

export type SubmitParams = {
  commitSha?: string;
  deadline?: string;
};

@Injectable({ providedIn: 'root' })
export class SubmissionsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/ms3/api/submissions`;

  create(body: SubmissionCreate): Observable<Submission> {
    return this.http.post<Submission>(this.baseUrl, body);
  }

  list(challengeId: string, status?: SubmissionStatus): Observable<Submission[]> {
    return this.http.get<Submission[]>(this.baseUrl, {
      params: toHttpParams({ challengeId, status }),
    });
  }

  get(id: string): Observable<Submission> {
    return this.http.get<Submission>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  submit(id: string, params: SubmitParams = {}): Observable<Submission> {
    return this.http.post<Submission>(`${this.baseUrl}/${encodeURIComponent(id)}/submit`, null, {
      params: toHttpParams({ commitSha: params.commitSha, deadline: params.deadline }),
    });
  }

  getVerdict(id: string): Observable<Verdict> {
    return this.http.get<Verdict>(`${this.baseUrl}/${encodeURIComponent(id)}/verdict`);
  }

  saveVerdict(id: string, verdict: Verdict): Observable<Verdict> {
    return this.http.put<Verdict>(`${this.baseUrl}/${encodeURIComponent(id)}/verdict`, verdict);
  }
}
