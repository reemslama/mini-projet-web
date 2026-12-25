import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";

import { API_BASE_URL } from "../config/environment";
import type { ApiError } from "../models/arena.models";
import { normalizeApiError } from "./errors";
import { http, apiRequest, configureApiAuth } from "./http";
import { toQueryString } from "./query";

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { "content-type": "application/json" },
  });
}

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    return error as ApiError;
  }
  throw new Error("Expected promise to reject");
}

describe("http", () => {
  let fetchSpy: ReturnType<typeof spyOn>;
  let tokenGetter: () => string | undefined;
  let refreshImpl: () => Promise<string | undefined>;
  let forbiddenImpl: (error: ApiError) => void;

  beforeEach(() => {
    fetchSpy = spyOn(globalThis, "fetch");
    tokenGetter = () => undefined;
    refreshImpl = async () => undefined;
    forbiddenImpl = () => undefined;
    configureApiAuth({
      getToken: () => tokenGetter(),
      refreshToken: () => refreshImpl(),
      onForbidden: (error) => forbiddenImpl(error),
    });
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it("builds URL with API_BASE_URL, path and query string", async () => {
    fetchSpy.mockResolvedValue(jsonResponse({ ok: true }));

    await http.get("/ms1/api/challenges", {
      query: { tag: "ai", page: 2, active: true, skipped: undefined, empty: "" },
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE_URL}/ms1/api/challenges?tag=ai&page=2&active=true`);
    expect(init.method).toBe("GET");
  });

  it("omits query string when no query options are provided", async () => {
    fetchSpy.mockResolvedValue(jsonResponse({ ok: true }));

    await http.get("/health");

    const [url] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE_URL}/health`);
  });

  it("attaches Authorization Bearer header when configureApiAuth provides a token", async () => {
    tokenGetter = () => "token-123";
    fetchSpy.mockResolvedValue(jsonResponse({ ok: true }));

    await http.get("/protected");

    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token-123");
  });

  it("does not attach Authorization when auth is false", async () => {
    tokenGetter = () => "token-123";
    fetchSpy.mockResolvedValue(jsonResponse({ ok: true }));

    await http.get("/public", { auth: false });

    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("sends JSON body and Content-Type for mutations", async () => {
    fetchSpy.mockResolvedValue(jsonResponse({ id: "1" }, { status: 201 }));

    const result = await http.post<{ id: string }>("/items", { name: "demo" });

    expect(result).toEqual({ id: "1" });
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ name: "demo" }));
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("refreshes token on 401 and retries once with the new token", async () => {
    let currentToken = "expired-token";
    tokenGetter = () => currentToken;
    const refreshMock = mock(async () => {
      currentToken = "fresh-token";
      return currentToken;
    });
    refreshImpl = refreshMock;

    fetchSpy
      .mockResolvedValueOnce(jsonResponse({ message: "Unauthorized" }, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ value: 42 }));

    const result = await apiRequest<{ value: number }>("/secure");

    expect(result).toEqual({ value: 42 });
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const [, secondInit] = fetchSpy.mock.calls[1] as [string, RequestInit];
    expect((secondInit.headers as Record<string, string>).Authorization).toBe("Bearer fresh-token");
  });

  it("does not loop when token refresh fails", async () => {
    tokenGetter = () => "expired-token";
    const refreshMock = mock(async () => undefined);
    refreshImpl = refreshMock;
    fetchSpy.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, { status: 401 }));

    const error = await captureError(apiRequest("/secure"));

    expect(error.status).toBe(401);
    expect(error.message).toBe("Unauthorized");
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("does not refresh a second time when the retried request is still 401", async () => {
    tokenGetter = () => "token";
    const refreshMock = mock(async () => "new-token");
    refreshImpl = refreshMock;
    fetchSpy.mockResolvedValue(jsonResponse({ message: "Still unauthorized" }, { status: 401 }));

    const error = await captureError(apiRequest("/secure"));

    expect(error.status).toBe(401);
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("invokes onForbidden and throws normalized ApiError on 403", async () => {
    const body = { code: "FORBIDDEN", message: "Not allowed" };
    const forbiddenMock = mock((_error: ApiError) => undefined);
    forbiddenImpl = forbiddenMock;
    fetchSpy.mockResolvedValue(jsonResponse(body, { status: 403 }));

    const error = await captureError(http.get("/admin"));

    expect(error).toEqual({
      status: 403,
      code: "FORBIDDEN",
      message: "Not allowed",
      details: body,
    });
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(forbiddenMock.mock.calls[0]?.[0]).toEqual(error);
  });

  it("normalizes network failures with status 0 and the error message", async () => {
    const networkError = new TypeError("Failed to fetch");
    fetchSpy.mockRejectedValue(networkError);

    const error = await captureError(http.get("/down"));

    expect(error.status).toBe(0);
    expect(error.code).toBe("HTTP_0");
    expect(error.message).toBe("Failed to fetch");
    expect(error.details).toBe(networkError);
  });

  it("uses the friendly network error message when fetch rejects without a message", async () => {
    fetchSpy.mockRejectedValue(undefined);

    const error = await captureError(http.get("/down"));

    expect(error).toEqual({
      status: 0,
      code: "HTTP_0",
      message: "Network error. Check your connection and try again.",
    });
  });

  it("normalizes non-2xx JSON error bodies into ApiError", async () => {
    const body = { code: "VALIDATION_ERROR", message: "Title is required", field: "title" };
    fetchSpy.mockResolvedValue(
      jsonResponse(body, { status: 400, statusText: "Bad Request" }),
    );

    const error = await captureError(http.post("/challenges", {}));

    expect(error).toEqual({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Title is required",
      details: body,
    });
  });

  it("returns undefined for 204 No Content", async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 204 }));

    const result = await http.delete<void>("/items/1");

    expect(result).toBeUndefined();
  });

  it("forwards AbortSignal to fetch", async () => {
    const controller = new AbortController();
    fetchSpy.mockResolvedValue(jsonResponse({ ok: true }));

    await http.get("/slow", { signal: controller.signal });

    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBe(controller.signal);
  });

  it("parses non-JSON success responses as text", async () => {
    fetchSpy.mockResolvedValue(
      new Response("plain text", { status: 200, headers: { "content-type": "text/plain" } }),
    );

    const result = await http.get<string>("/text");

    expect(result).toBe("plain text");
  });
});

describe("normalizeApiError", () => {
  it("uses message and code from an object body", () => {
    const body = { message: "Bad input", code: "INVALID", extra: true };
    expect(normalizeApiError(400, body, "fallback")).toEqual({
      status: 400,
      code: "INVALID",
      message: "Bad input",
      details: body,
    });
  });

  it("falls back to the error property for message", () => {
    expect(normalizeApiError(500, { error: "Boom" }, "fallback")).toEqual({
      status: 500,
      code: "HTTP_500",
      message: "Boom",
      details: { error: "Boom" },
    });
  });

  it("uses the fallback when object body has no message or error", () => {
    const body = { code: "WEIRD" };
    expect(normalizeApiError(422, body, "fallback")).toEqual({
      status: 422,
      code: "WEIRD",
      message: "fallback",
      details: body,
    });
  });

  it("defaults code to HTTP_<status> when code is not a string", () => {
    expect(normalizeApiError(409, { message: "Conflict", code: 7 }, "fallback")).toEqual({
      status: 409,
      code: "HTTP_409",
      message: "Conflict",
      details: { message: "Conflict", code: 7 },
    });
  });

  it("uses a non-empty string body as message and details", () => {
    expect(normalizeApiError(503, "Service unavailable", "fallback")).toEqual({
      status: 503,
      code: "HTTP_503",
      message: "Service unavailable",
      details: "Service unavailable",
    });
  });

  it("uses the fallback for blank string and non-object bodies", () => {
    expect(normalizeApiError(404, "   ", "Not found")).toEqual({
      status: 404,
      code: "HTTP_404",
      message: "Not found",
    });
    expect(normalizeApiError(0, undefined, "Network error")).toEqual({
      status: 0,
      code: "HTTP_0",
      message: "Network error",
    });
  });
});

describe("toQueryString", () => {
  it("returns an empty string when there are no usable values", () => {
    expect(toQueryString({})).toBe("");
    expect(toQueryString({ a: undefined, b: null, c: "" })).toBe("");
  });

  it("skips empty values but keeps false and zero", () => {
    expect(
      toQueryString({ page: 0, active: false, name: undefined, tag: null, q: "" }),
    ).toBe("?page=0&active=false");
  });

  it("encodes keys and values with URLSearchParams", () => {
    expect(toQueryString({ q: "a b&c", "x y": "1" })).toBe("?q=a+b%26c&x+y=1");
  });
});
