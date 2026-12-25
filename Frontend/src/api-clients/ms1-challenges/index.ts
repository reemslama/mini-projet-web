import { http } from "../../core/api/http";
import type { Page } from "../../core/models/arena.models";
import type { components, paths } from "./api.types";

export type ChallengeStatus = components["schemas"]["ChallengeStatus"];
export type ChallengeCreate = components["schemas"]["ChallengeCreate"];
export type Challenge = components["schemas"]["Challenge"];
export type AcceptanceCriterion = components["schemas"]["AcceptanceCriterion"];
export type Prize = components["schemas"]["Prize"];
export type ChallengePage = Page<Challenge>;

export type ChallengeListParams = {
  tag?: string;
  status?: ChallengeStatus;
  minPrize?: number;
  page?: number;
  size?: number;
};

type ChallengeListResponse =
  paths["/api/challenges"]["get"]["responses"][200]["content"]["application/json"];

const base = "/ms1/api/challenges";

export const challengesApi = {
  async list(params: ChallengeListParams = {}): Promise<ChallengePage> {
    const response = await http.get<ChallengeListResponse>(base, {
      query: {
        tag: params.tag,
        status: params.status,
        minPrize: params.minPrize,
        page: params.page,
        size: params.size,
      },
    });
    return {
      content: response.content ?? [],
      totalElements: response.totalElements ?? 0,
      totalPages: response.totalPages ?? 0,
      number: response.number ?? 0,
      size: response.size ?? params.size ?? 20,
    };
  },
  get(id: string) {
    return http.get<Challenge>(`${base}/${encodeURIComponent(id)}`);
  },
  create(body: ChallengeCreate) {
    return http.post<Challenge>(base, body);
  },
  update(id: string, body: ChallengeCreate) {
    return http.put<Challenge>(`${base}/${encodeURIComponent(id)}`, body);
  },
  remove(id: string) {
    return http.delete<void>(`${base}/${encodeURIComponent(id)}`);
  },
  publish(id: string) {
    return http.post<Challenge>(`${base}/${encodeURIComponent(id)}/publish`);
  },
  setStatus(id: string, status: ChallengeStatus) {
    return http.patch<Challenge>(`${base}/${encodeURIComponent(id)}/status`, undefined, {
      query: { status },
    });
  },
  criteria(id: string) {
    return http.get<AcceptanceCriterion[]>(`${base}/${encodeURIComponent(id)}/acceptance-criteria`);
  },
  setCriteria(id: string, criteria: AcceptanceCriterion[]) {
    return http.put<AcceptanceCriterion[]>(
      `${base}/${encodeURIComponent(id)}/acceptance-criteria`,
      criteria,
    );
  },
  prizes(id: string) {
    return http.get<Prize[]>(`${base}/${encodeURIComponent(id)}/prizes`);
  },
  setPrizes(id: string, prizes: Prize[]) {
    return http.put<Prize[]>(`${base}/${encodeURIComponent(id)}/prizes`, prizes);
  },
};
