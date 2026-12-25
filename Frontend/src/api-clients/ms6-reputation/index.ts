import { http } from "../../core/api/http";
import type { components } from "./api.types";

export type ReputationProfile = components["schemas"]["ReputationProfile"];
export type Badge = components["schemas"]["Badge"];
export type RankingEntry = components["schemas"]["RankingEntry"];
export type ReputationEvent = components["schemas"]["ReputationEvent"];

export type RankingParams = {
  skill?: string;
  page?: number;
  size?: number;
};

const base = "/ms6/api";

export const reputationApi = {
  profile(id: string) {
    return http.get<ReputationProfile>(`${base}/developers/${encodeURIComponent(id)}/reputation`);
  },
  badges(id: string) {
    return http.get<Badge[]>(`${base}/developers/${encodeURIComponent(id)}/badges`);
  },
  rankings(params: RankingParams = {}) {
    return http.get<RankingEntry[]>(`${base}/rankings`, {
      query: { skill: params.skill, page: params.page, size: params.size },
    });
  },
  recordEvent(body: ReputationEvent) {
    return http.post<{ status: string }>(`${base}/reputation/events`, body);
  },
};
