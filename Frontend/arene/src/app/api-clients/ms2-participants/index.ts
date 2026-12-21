import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { toHttpParams } from '@/core/api/query';
import { API_BASE_URL } from '@/core/config/environment';

import type { components, paths } from './api.types';

export type Utilisateur = components['schemas']['Utilisateur'];
export type UtilisateurCreate = components['schemas']['UtilisateurCreate'];
export type Equipe = components['schemas']['Equipe'];
export type MembreEquipe = components['schemas']['MembreEquipe'];
export type Candidature = components['schemas']['Candidature'];
export type CandidatureCreate = components['schemas']['CandidatureCreate'];
export type CandidatureUpdate = components['schemas']['CandidatureUpdate'];
export type TypeCandidature = components['schemas']['TypeCandidature'];
export type StatutCandidature = components['schemas']['StatutCandidature'];
export type Niveau = components['schemas']['Niveau'];

export type ApplicationFilters = {
  challengeId?: string;
  deposantId?: string;
  equipeId?: string;
};

type ApplicationListResponse =
  paths['/api/applications']['get']['responses'][200]['content']['application/json'];

@Injectable({ providedIn: 'root' })
export class ParticipantsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/ms2/api`;

  // ---- Users (MS2 identity/profile store) ----

  listUsers(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(`${this.baseUrl}/users`);
  }

  createUser(body: UtilisateurCreate): Observable<Utilisateur> {
    return this.http.post<Utilisateur>(`${this.baseUrl}/users`, body);
  }

  getUser(id: string): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.baseUrl}/users/${encodeURIComponent(id)}`);
  }

  updateUser(id: string, body: UtilisateurCreate): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${this.baseUrl}/users/${encodeURIComponent(id)}`, body);
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/users/${encodeURIComponent(id)}`);
  }

  userTeams(userId: string): Observable<Equipe[]> {
    return this.http.get<Equipe[]>(`${this.baseUrl}/users/${encodeURIComponent(userId)}/teams`);
  }

  // ---- Applications / candidatures ----

  listApplications(filters: ApplicationFilters = {}): Observable<Candidature[]> {
    return this.http.get<ApplicationListResponse>(`${this.baseUrl}/applications`, {
      params: toHttpParams({
        challengeId: filters.challengeId,
        deposantId: filters.deposantId,
        equipeId: filters.equipeId,
      }),
    });
  }

  getApplication(id: string): Observable<Candidature> {
    return this.http.get<Candidature>(`${this.baseUrl}/applications/${encodeURIComponent(id)}`);
  }

  createApplication(body: CandidatureCreate): Observable<Candidature> {
    return this.http.post<Candidature>(`${this.baseUrl}/applications`, body);
  }

  updateApplication(id: string, body: CandidatureUpdate): Observable<Candidature> {
    return this.http.put<Candidature>(`${this.baseUrl}/applications/${encodeURIComponent(id)}`, body);
  }

  deleteApplication(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/applications/${encodeURIComponent(id)}`);
  }

  listChallengeApplications(challengeId: string): Observable<Candidature[]> {
    return this.http.get<Candidature[]>(
      `${this.baseUrl}/challenges/${encodeURIComponent(challengeId)}/applications`,
    );
  }

  apply(challengeId: string, body: CandidatureCreate): Observable<Candidature> {
    return this.http.post<Candidature>(
      `${this.baseUrl}/challenges/${encodeURIComponent(challengeId)}/applications`,
      body,
    );
  }
}
