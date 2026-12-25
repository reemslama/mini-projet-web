import type { ApiError } from "../models/arena.models";

export function normalizeApiError(status: number, body: unknown, fallback: string): ApiError {
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    const message =
      (typeof record.message === "string" && record.message) ||
      (typeof record.error === "string" && record.error) ||
      fallback;
    const code = typeof record.code === "string" ? record.code : `HTTP_${status}`;
    return { status, code, message, details: body };
  }
  if (typeof body === "string" && body.trim()) {
    return { status, code: `HTTP_${status}`, message: body, details: body };
  }
  return { status, code: `HTTP_${status}`, message: fallback };
}
