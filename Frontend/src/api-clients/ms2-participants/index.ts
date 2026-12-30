import { http } from "../../core/api/http";
import type { components, paths } from "./api.types";

export type Utilisateur = components["schemas"]["Utilisateur"];
export type UtilisateurCreate = components["schemas"]["UtilisateurCreate"];
export type Equipe = components["schemas"]["Equipe"];
export type MembreEquipe = components["schemas"]["MembreEquipe"];
export type Candidature = components["schemas"]["Candidature"];
export type CandidatureCreate = components["schemas"]["CandidatureCreate"];
export type CandidatureUpdate = components["schemas"]["CandidatureUpdate"];
export type TypeCandidature = components["schemas"]["TypeCandidature"];
export type StatutCandidature = components["schemas"]["StatutCandidature"];
export type Niveau = components["schemas"]["Niveau"];

export type ApplicationFilters = {
  challengeId?: string;
  deposantId?: string;
  equipeId?: string;
};

type ApplicationListResponse =
  paths["/api/applications"]["get"]["responses"][200]["content"]["application/json"];

const base = "/ms2/api";

export type RegisterPayload = {
  prenom: string;
  nom: string;
  email: string;
  pseudo: string;
  password: string;
  role?: "DEVELOPER" | "COMPANY";
};

export const participantsApi = {
  register(body: RegisterPayload) {
    return http.post<Utilisateur>(`${base}/auth/register`, body);
  },
  listUsers() {
    return http.get<Utilisateur[]>(`${base}/users`);
  },
  createUser(body: UtilisateurCreate) {
    return http.post<Utilisateur>(`${base}/users`, body);
  },
  getUser(id: string) {
    return http.get<Utilisateur>(`${base}/users/${encodeURIComponent(id)}`);
  },
  updateUser(id: string, body: UtilisateurCreate) {
    return http.put<Utilisateur>(`${base}/users/${encodeURIComponent(id)}`, body);
  },
  deleteUser(id: string) {
    return http.delete<void>(`${base}/users/${encodeURIComponent(id)}`);
  },
  userTeams(userId: string) {
    return http.get<Equipe[]>(`${base}/users/${encodeURIComponent(userId)}/teams`);
  },
  listApplications(filters: ApplicationFilters = {}) {
    return http.get<ApplicationListResponse>(`${base}/applications`, {
      query: {
        challengeId: filters.challengeId,
        deposantId: filters.deposantId,
        equipeId: filters.equipeId,
      },
    });
  },
  getApplication(id: string) {
    return http.get<Candidature>(`${base}/applications/${encodeURIComponent(id)}`);
  },
  createApplication(body: CandidatureCreate) {
    return http.post<Candidature>(`${base}/applications`, body);
  },
  updateApplication(id: string, body: CandidatureUpdate) {
    return http.put<Candidature>(`${base}/applications/${encodeURIComponent(id)}`, body);
  },
  deleteApplication(id: string) {
    return http.delete<void>(`${base}/applications/${encodeURIComponent(id)}`);
  },
  listChallengeApplications(challengeId: string) {
    return http.get<Candidature[]>(`${base}/challenges/${encodeURIComponent(challengeId)}/applications`);
  },
  apply(challengeId: string, body: CandidatureCreate) {
    return http.post<Candidature>(
      `${base}/challenges/${encodeURIComponent(challengeId)}/applications`,
      body,
    );
  },
};
