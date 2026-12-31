export type AppRole = "DEVELOPER" | "COMPANY" | "EXPERT" | "ADMIN" | "TESTER";

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email?: string;
  roles: AppRole[];
  /** MS2 participant / MS6 developer id resolved from the Keycloak identity. */
  backendUserId?: number | string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

export type LoadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; error: ApiError };

export const ALL_ROLES: AppRole[] = ["DEVELOPER", "COMPANY", "EXPERT", "ADMIN", "TESTER"];
