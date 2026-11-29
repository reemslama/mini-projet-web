import { computed, inject, Injectable, signal } from '@angular/core';
import Keycloak, { type KeycloakInitOptions } from 'keycloak-js';

import { KEYCLOAK_CONFIG, ROLE_CLAIM_PATH } from '@/core/config/environment';
import type { AppRole, AuthUser } from '@/core/models/arena.models';

type UnknownRecord = Record<string, unknown>;

const ROLE_NAMES: Readonly<Record<string, AppRole>> = {
  company: 'COMPANY',
  developer: 'DEVELOPER',
  expert: 'EXPERT',
  admin: 'ADMIN',
};

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readClaimPath(source: unknown, path: string): unknown {
  return path
    .split('.')
    .filter(Boolean)
    .reduce<unknown>((current, key) => (isRecord(current) ? current[key] : undefined), source);
}

function decodeJwtPayload(token: string): UnknownRecord | null {
  try {
    const parts = token.split('.');
    const payload = parts[1];
    if (!payload || typeof globalThis.atob !== 'function') {
      return null;
    }
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const parsed: unknown = JSON.parse(globalThis.atob(normalized));
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function stringClaim(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function collectRoleClaims(claims: UnknownRecord): string[] {
  const values: unknown[] = [];
  const realmRoles = readClaimPath(claims, ROLE_CLAIM_PATH);

  if (Array.isArray(realmRoles)) {
    values.push(...realmRoles);
  } else if (isRecord(realmRoles) && Array.isArray(realmRoles['roles'])) {
    values.push(...realmRoles['roles']);
  }

  const clientRoles = claims['resource_access'];
  if (isRecord(clientRoles)) {
    const clientIds = [KEYCLOAK_CONFIG.clientId, ...Object.keys(clientRoles)];
    for (const clientId of clientIds) {
      const entry = clientRoles[clientId];
      if (isRecord(entry) && Array.isArray(entry['roles'])) {
        values.push(...entry['roles']);
      }
    }
  }

  return values.filter((value): value is string => typeof value === 'string');
}

function toAppRoles(values: string[]): AppRole[] {
  const roles = new Set<AppRole>();
  for (const value of values) {
    const role = ROLE_NAMES[value.trim().toLowerCase()];
    if (role) {
      roles.add(role);
    }
  }
  return [...roles];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userState = signal<AuthUser | null>(null);
  private client?: Keycloak;
  private initializationStarted = false;

  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.userState() !== null);
  readonly roles = computed<AppRole[]>(() => this.userState()?.roles ?? []);

  /**
   * Called once from an app initializer. Returns immediately so a slow or
   * unavailable Keycloak server can never block the public routes from rendering.
   */
  async init(): Promise<void> {
    if (this.initializationStarted || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.initializationStarted = true;
    void this.initializeKeycloak();
  }

  private async initializeKeycloak(): Promise<void> {
    try {
      const client = new Keycloak({
        url: KEYCLOAK_CONFIG.url,
        realm: KEYCLOAK_CONFIG.realm,
        clientId: KEYCLOAK_CONFIG.clientId,
      });
      const options: KeycloakInitOptions = {
        onLoad: 'check-sso',
        pkceMethod: 'S256',
      };
      if (KEYCLOAK_CONFIG.silentCheckSsoRedirectUri) {
        options.silentCheckSsoRedirectUri = KEYCLOAK_CONFIG.silentCheckSsoRedirectUri;
      }

      await client.init(options);
      this.client = client;
      this.syncUser();
    } catch (error) {
      this.client = undefined;
      this.userState.set(null);
      console.warn('[ARÈNE] Keycloak is unavailable; continuing with anonymous access.', error);
    }
  }

  async login(): Promise<void> {
    if (!this.client || typeof window === 'undefined') {
      console.warn('[ARÈNE] Login is unavailable because Keycloak did not initialize.');
      return;
    }

    try {
      await this.client.login({ redirectUri: window.location.href });
    } catch (error) {
      console.warn('[ARÈNE] Login could not be started.', error);
    }
  }

  async logout(): Promise<void> {
    const client = this.client;
    this.userState.set(null);

    if (!client || typeof window === 'undefined') {
      return;
    }

    try {
      await client.logout({ redirectUri: window.location.origin });
    } catch (error) {
      console.warn('[ARÈNE] Logout could not be completed.', error);
    }
  }

  /** Any role requested of an administrator is granted through inheritance. */
  hasRole(role: AppRole): boolean {
    const roles = this.roles();
    return roles.includes('ADMIN') || roles.includes(role);
  }

  async refresh(): Promise<boolean> {
    if (!this.client?.authenticated) {
      return false;
    }

    try {
      await this.client.updateToken(30);
      this.syncUser();
      return this.client.authenticated;
    } catch (error) {
      console.warn('[ARÈNE] The session could not be refreshed.', error);
      return false;
    }
  }

  /** Bearer token for the HTTP interceptor. Returns null when anonymous. */
  getToken(): string | null {
    return this.client?.authenticated && this.client.token ? this.client.token : null;
  }

  private syncUser(): void {
    const client = this.client;
    if (!client?.authenticated) {
      this.userState.set(null);
      return;
    }

    const claims = isRecord(client.tokenParsed)
      ? client.tokenParsed
      : client.token
        ? decodeJwtPayload(client.token)
        : null;

    const keycloakId = stringClaim(claims?.['sub']) ?? client.subject ?? '';
    const displayName =
      stringClaim(claims?.['name']) ??
      stringClaim(claims?.['preferred_username']) ??
      stringClaim(claims?.['email']) ??
      keycloakId;
    const email = stringClaim(claims?.['email']);
    const roles = claims ? toAppRoles(collectRoleClaims(claims)) : [];

    this.userState.set({
      keycloakId,
      displayName,
      ...(email ? { email } : {}),
      roles,
    });
  }
}
