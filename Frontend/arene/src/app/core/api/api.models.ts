export type { ApiError, Page } from '@/core/models/arena.models';

export type QueryValue = string | number | boolean | undefined | null;

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
}
