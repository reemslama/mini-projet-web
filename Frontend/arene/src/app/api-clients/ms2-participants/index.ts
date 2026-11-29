import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from '@/core/config/environment';

import type { components } from './api.types';

export type DeveloperCreate = components['schemas']['DeveloperCreate'];
export type Developer = components['schemas']['Developer'];
export type TeamCreate = components['schemas']['TeamCreate'];
export type Team = components['schemas']['Team'];
export type ApplicationCreate = components['schemas']['ApplicationCreate'];
export type Application = components['schemas']['Application'];
export type ApplicationStatus = NonNullable<components['schemas']['Application']['status']>;

@Injectable({ providedIn: 'root' })
export class ParticipantsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/ms2/api`;

  createDeveloper(body: DeveloperCreate): Observable<Developer> {
    return this.http.post<Developer>(`${this.baseUrl}/developers`, body);
  }

  getDeveloper(id: string): Observable<Developer> {
    return this.http.get<Developer>(`${this.baseUrl}/developers/${encodeURIComponent(id)}`);
  }

  createTeam(body: TeamCreate): Observable<Team> {
    return this.http.post<Team>(`${this.baseUrl}/teams`, body);
  }

  getTeam(id: string): Observable<Team> {
    return this.http.get<Team>(`${this.baseUrl}/teams/${encodeURIComponent(id)}`);
  }

  listApplications(challengeId: string): Observable<Application[]> {
    return this.http.get<Application[]>(
      `${this.baseUrl}/challenges/${encodeURIComponent(challengeId)}/applications`,
    );
  }

  apply(challengeId: string, body: ApplicationCreate): Observable<Application> {
    return this.http.post<Application>(
      `${this.baseUrl}/challenges/${encodeURIComponent(challengeId)}/applications`,
      body,
    );
  }
}
