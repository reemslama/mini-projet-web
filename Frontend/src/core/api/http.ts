import { API_BASE_URL } from "../config/environment";
import type { ApiError } from "../models/arena.models";
import { normalizeApiError } from "./errors";
import { toQueryString, type QueryValue } from "./query";

type TokenGetter = () => string | undefined;
type TokenRefresher = () => Promise<string | undefined>;

let getToken: TokenGetter = () => undefined;
let refreshToken: TokenRefresher = async () => undefined;
let onForbidden: ((error: ApiError) => void) | undefined;

export function configureApiAuth(opts: {
  getToken?: TokenGetter;
  refreshToken?: TokenRefresher;
  onForbidden?: (error: ApiError) => void;
}) {
  if (opts.getToken) getToken = opts.getToken;
  if (opts.refreshToken) refreshToken = opts.refreshToken;
  if (opts.onForbidden) onForbidden = opts.onForbidden;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  auth?: boolean;
  retry?: boolean;
  signal?: AbortSignal;
}

async function parseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (response.status === 204) return undefined;
  if (contentType.includes("application/json")) {
    return response.json();
  }
  const text = await response.text();
  return text || undefined;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    headers = {},
    auth = true,
    retry = true,
    signal,
  } = options;

  const url = `${API_BASE_URL}${path}${query ? toQueryString(query) : ""}`;
  const finalHeaders: Record<string, string> = { ...headers };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    throw normalizeApiError(0, err, "Network error. Check your connection and try again.");
  }

  if (response.status === 401 && auth && retry) {
    const newToken = await refreshToken();
    if (newToken) {
      return apiRequest<T>(path, { ...options, retry: false });
    }
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    const error = normalizeApiError(response.status, payload, response.statusText || "Request failed");
    if (response.status === 403 && onForbidden) onForbidden(error);
    throw error;
  }

  return payload as T;
}

export const http = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "method">) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
