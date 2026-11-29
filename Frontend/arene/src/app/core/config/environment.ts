/**
 * Runtime configuration for the ARÈNE frontend.
 *
 * Values below are development defaults. A host page may override them before the
 * Angular bundle is evaluated by defining `window.__ARENE_CONFIG__`. Every override
 * is validated before use, so a partial or malformed object cannot break bootstrap.
 *
 * NOTE: the Keycloak realm and client values are assumptions and MUST be confirmed
 * with the backend team. Authentication is optional at startup: if Keycloak is not
 * reachable, the app stays anonymous and all public routes keep working.
 */

interface KeycloakSettings {
  url: string;
  realm: string;
  clientId: string;
  /** Set only when a silent SSO iframe document is actually deployed at that URL. */
  silentCheckSsoRedirectUri?: string;
}

interface ArenaRuntimeConfig {
  apiBaseUrl?: string;
  keycloak?: Partial<KeycloakSettings>;
  roleClaimPath?: string;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function runtimeConfig(): UnknownRecord {
  const candidate = (globalThis as { __ARENE_CONFIG__?: unknown }).__ARENE_CONFIG__;
  return isRecord(candidate) ? candidate : {};
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

const runtime = runtimeConfig();
const keycloakOverrides = isRecord(runtime['keycloak']) ? runtime['keycloak'] : {};
const silentRedirect = keycloakOverrides['silentCheckSsoRedirectUri'];

export const API_BASE_URL = stringValue(runtime['apiBaseUrl'], 'http://localhost:8080').replace(/\/+$/, '');

export const KEYCLOAK_CONFIG: KeycloakSettings = {
  url: stringValue(keycloakOverrides['url'], 'http://localhost:8080/auth'),
  realm: stringValue(keycloakOverrides['realm'], 'arene'),
  clientId: stringValue(keycloakOverrides['clientId'], 'arene-frontend'),
  silentCheckSsoRedirectUri:
    typeof silentRedirect === 'string' && silentRedirect.trim().length > 0 ? silentRedirect : undefined,
};

export const ROLE_CLAIM_PATH = stringValue(runtime['roleClaimPath'], 'realm_access.roles');
