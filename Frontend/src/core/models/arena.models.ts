export type AppRole = "DEVELOPER" | "COMPANY" | "EXPERT" | "ADMIN";

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email?: string;
  roles: AppRole[];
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

export const ALL_ROLES: AppRole[] = ["DEVELOPER", "COMPANY", "EXPERT", "ADMIN"];
