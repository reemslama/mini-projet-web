import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from '@/core/config/environment';

import type { components, paths } from './api.types';

export type VerificationRequest = components['schemas']['VerificationRequest'];
export type Verification = components['schemas']['Verification'];
export type VerificationStatus = NonNullable<components['schemas']['Verification']['status']>;
export type SimilarityReport = components['schemas']['SimilarityReport'];

export type SimilarityAnalysisRequest =
  paths['/api/similarity/analyze']['post']['requestBody']['content']['application/json'];
export type SubmissionSummary =
  paths['/api/ai/summarize/{submissionId}']['post']['responses'][200]['content']['application/json'];

@Injectable({ providedIn: 'root' })
export class VerificationApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/ms5/api`;

  start(body: VerificationRequest): Observable<Verification> {
    return this.http.post<Verification>(`${this.baseUrl}/verifications`, body);
  }

  get(id: string): Observable<Verification> {
    return this.http.get<Verification>(`${this.baseUrl}/verifications/${encodeURIComponent(id)}`);
  }

  logs(id: string): Observable<string> {
    return this.http.get(`${this.baseUrl}/verifications/${encodeURIComponent(id)}/logs`, {
      responseType: 'text',
    });
  }

  analyzeSimilarity(body: SimilarityAnalysisRequest): Observable<SimilarityReport> {
    return this.http.post<SimilarityReport>(`${this.baseUrl}/similarity/analyze`, body);
  }

  getSimilarity(submissionId: string): Observable<SimilarityReport> {
    return this.http.get<SimilarityReport>(
      `${this.baseUrl}/similarity/${encodeURIComponent(submissionId)}`,
    );
  }

  summarize(submissionId: string): Observable<SubmissionSummary> {
    return this.http.post<SubmissionSummary>(
      `${this.baseUrl}/ai/summarize/${encodeURIComponent(submissionId)}`,
      null,
    );
  }
}
