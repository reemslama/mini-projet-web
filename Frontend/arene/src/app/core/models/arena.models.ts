export type AppRole = 'COMPANY' | 'DEVELOPER' | 'EXPERT' | 'ADMIN';

export interface AuthUser {
  keycloakId: string;
  displayName: string;
  email?: string;
  roles: AppRole[];
}

export type ViewState = 'loading' | 'empty' | 'error' | 'success';

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ApiError {
  status: number;
  message: string;
  timestamp?: string;
  error?: string;
  path?: string;
}

export function emptyPage<T>(size = 20): Page<T> {
  return { content: [], totalElements: 0, totalPages: 0, number: 0, size };
}
