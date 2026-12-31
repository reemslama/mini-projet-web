/**
 * Runtime configuration for the ARÈNE frontend.
 *
 * Defaults are development-safe. A host page may override by defining
 * `window.__ARENE_CONFIG__` before the bundle is evaluated.
 */

interface KeycloakSettings {
  url: string;
  realm: string;
  clientId: string;
  silentCheckSsoRedirectUri?: string;
}

interface ArenaRuntimeConfig {
  apiBaseUrl?: string;
  keycloak?: Partial<KeycloakSettings>;
  roleClaimPath?: string;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function runtimeConfig(): UnknownRecord {
  const candidate = (globalThis as { __ARENE_CONFIG__?: unknown }).__ARENE_CONFIG__;
  return isRecord(candidate) ? candidate : {};
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
}

const runtime = runtimeConfig();
const keycloakOverrides = isRecord(runtime["keycloak"]) ? runtime["keycloak"] : {};
const silentRedirect = keycloakOverrides["silentCheckSsoRedirectUri"];
const defaultSilentRedirect =
  typeof window !== "undefined" ? `${window.location.origin}/silent-check-sso.html` : undefined;

function defaultKeycloakUrl(): string {
  if (typeof window !== "undefined") {
    const host = window.location.hostname; // keeps localhost vs 127.0.0.1 aligned with the app origin
    if (host === "localhost" || host === "127.0.0.1") return `http://${host}:8180`;
  }
  return "http://localhost:8180";
}

// Same origin by default: the frontend server proxies /ms* to the API Gateway.
export const API_BASE_URL = stringValue(runtime["apiBaseUrl"], "").replace(/\/+$/, "");

export const KEYCLOAK_ENABLED = runtime["keycloakEnabled"] !== false;

export const KEYCLOAK_CONFIG: KeycloakSettings = {
  url: stringValue(keycloakOverrides["url"], defaultKeycloakUrl()),
  realm: stringValue(keycloakOverrides["realm"], "arene"),
  clientId: stringValue(keycloakOverrides["clientId"], "arene-frontend"),
  silentCheckSsoRedirectUri:
    typeof silentRedirect === "string" && silentRedirect.trim().length > 0
      ? silentRedirect
      : defaultSilentRedirect,
};

export const ROLE_CLAIM_PATH = stringValue(runtime["roleClaimPath"], "realm_access.roles");
