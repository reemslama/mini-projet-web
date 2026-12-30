import Keycloak, { type KeycloakInitOptions } from "keycloak-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { KEYCLOAK_CONFIG, KEYCLOAK_ENABLED, ROLE_CLAIM_PATH } from "../config/environment";
import { configureApiAuth } from "../api/http";
import { resolveBackendUser } from "./identity";
import type { ApiError, AppRole, AuthUser } from "../models/arena.models";

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

interface AuthContextValue {
  ready: boolean;
  isAuthenticated: boolean;
  user: AuthUser | null;
  roles: AppRole[];
  hasRole: (...roles: AppRole[]) => boolean;
  setBackendUserId: (id: string | undefined) => void;
  /** Redirects the browser to the Keycloak login page. */
  login: (redirectUri?: string) => Promise<void>;
  /** Redirects to Keycloak with an identity provider hint (github/google). */
  loginWithProvider: (provider: "github" | "google", redirectUri?: string) => Promise<void>;
  /** Signs up through the Keycloak registration page. */
  register: (redirectUri?: string) => Promise<void>;
  /**
   * Signs in from the in-app form with the Keycloak password grant, so the
   * user never leaves the Arène auth screen.
   */
  loginWithPassword: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getToken: () => string | undefined;
  refresh: () => Promise<string | undefined>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ROLE_MAP: Record<string, AppRole> = {
  developer: "DEVELOPER",
  company: "COMPANY",
  expert: "EXPERT",
  admin: "ADMIN",
  tester: "TESTER",
};

function readClaimPath(source: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (!acc || typeof acc !== "object") return undefined;
    return (acc as Record<string, unknown>)[key];
  }, source);
}

function extractRoles(tokenParsed: unknown): AppRole[] {
  const raw = readClaimPath(tokenParsed, ROLE_CLAIM_PATH);
  const list = Array.isArray(raw) ? raw : [];
  const mapped = list
    .map((r) => (typeof r === "string" ? ROLE_MAP[r.toLowerCase()] : undefined))
    .filter((r): r is AppRole => Boolean(r));
  // ADMIN inherits every workspace role (documented security matrix).
  if (mapped.includes("ADMIN")) {
    for (const r of ["DEVELOPER", "COMPANY", "EXPERT"] as AppRole[]) {
      if (!mapped.includes(r)) mapped.push(r);
    }
  }
  // TESTER is a dev-only role for internal testing; it can see every screen. Do not ship.
  if (mapped.includes("TESTER")) {
    for (const r of ["DEVELOPER", "COMPANY", "EXPERT", "ADMIN"] as AppRole[]) {
      if (!mapped.includes(r)) mapped.push(r);
    }
  }
  return Array.from(new Set(mapped));
}

function buildUser(kc: Keycloak): AuthUser | null {
  const parsed = (kc.tokenParsed ?? {}) as Record<string, unknown>;
  const id = typeof parsed.sub === "string" ? parsed.sub : "";
  if (!id) return null;
  const username =
    (typeof parsed.preferred_username === "string" && parsed.preferred_username) || id;
  const given = typeof parsed.given_name === "string" ? parsed.given_name : "";
  const family = typeof parsed.family_name === "string" ? parsed.family_name : "";
  const name =
    (typeof parsed.name === "string" && parsed.name) ||
    [given, family].filter(Boolean).join(" ") ||
    username;
  const email = typeof parsed.email === "string" ? parsed.email : undefined;
  return { id, username, name, email, roles: extractRoles(parsed) };
}

function keycloakInstance(): Keycloak {
  return new Keycloak({
    url: KEYCLOAK_CONFIG.url,
    realm: KEYCLOAK_CONFIG.realm,
    clientId: KEYCLOAK_CONFIG.clientId,
  });
}

/** Keycloak token endpoint, used by the password grant. */
function tokenEndpoint(): string {
  return `${KEYCLOAK_CONFIG.url}/realms/${KEYCLOAK_CONFIG.realm}/protocol/openid-connect/token`;
}

async function passwordGrant(email: string, password: string): Promise<Record<string, string>> {
  const body = new URLSearchParams({
    grant_type: "password",
    client_id: KEYCLOAK_CONFIG.clientId,
    username: email,
    password,
    scope: "openid",
  });

  let response: Response;
  try {
    response = await fetch(tokenEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
  } catch {
    throw new AuthError("Keycloak est injoignable. Réessayez dans un instant.");
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string; error_description?: string };
    if (payload.error === "invalid_grant") {
      throw new AuthError("L'adresse ou le mot de passe ne correspond pas.");
    }
    if (payload.error === "invalid_client") {
      throw new AuthError("Client Keycloak non autorisé pour la connexion directe.");
    }
    throw new AuthError(payload.error_description || "Connexion impossible. Réessayez.");
  }

  return (await response.json()) as Record<string, string>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const kcRef = useRef<Keycloak | null>(null);
  const refreshingRef = useRef<Promise<string | undefined> | null>(null);
  const identityAbort = useRef<AbortController | null>(null);

  const syncFromKeycloak = useCallback(() => {
    const kc = kcRef.current;
    if (!kc) return;
    const next = buildUser(kc);
    setIsAuthenticated(Boolean(kc.authenticated));
    setUser(next);
    identityAbort.current?.abort();
    if (!kc.authenticated || !next) return;
    const controller = new AbortController();
    identityAbort.current = controller;
    resolveBackendUser(next, controller.signal)
      .then((backend) => {
        if (controller.signal.aborted) return;
        setUser((current) =>
          current && current.id === next.id && backend?.id
            ? { ...current, backendUserId: backend.id }
            : current,
        );
      })
      .catch(() => {
        // MS2 unavailable: identity-linked features show an honest unlinked state.
      });
  }, []);

  const refresh = useCallback(async (): Promise<string | undefined> => {
    const kc = kcRef.current;
    if (!kc || !kc.authenticated) return undefined;
    if (refreshingRef.current) return refreshingRef.current;
    refreshingRef.current = (async () => {
      try {
        const refreshed = await kc.updateToken(30);
        if (refreshed) syncFromKeycloak();
        return kc.token;
      } catch {
        // session dead; keep anonymous state
        setIsAuthenticated(false);
        setUser(null);
        return undefined;
      } finally {
        refreshingRef.current = null;
      }
    })();
    return refreshingRef.current;
  }, [syncFromKeycloak]);

  /** Attaches lifecycle handlers to an instance and makes it the active one. */
  const adopt = useCallback(
    (kc: Keycloak) => {
      kcRef.current = kc;
      kc.onAuthSuccess = () => syncFromKeycloak();
      kc.onAuthRefreshSuccess = () => syncFromKeycloak();
      kc.onAuthLogout = () => {
        setIsAuthenticated(false);
        setUser(null);
      };
      syncFromKeycloak();
    },
    [syncFromKeycloak],
  );

  useEffect(() => {
    configureApiAuth({
      getToken: () => kcRef.current?.token,
      refreshToken: () => refresh(),
      onForbidden: (_err: ApiError) => {
        // Navigation handled at route level; keep hook here for future use.
      },
    });

    if (!KEYCLOAK_ENABLED) {
      setReady(true);
      return;
    }

    const kc = keycloakInstance();
    const initOptions: KeycloakInitOptions = {
      onLoad: "check-sso",
      pkceMethod: "S256",
      checkLoginIframe: false,
      // Never fall back to a full-page redirect when the silent iframe check
      // is unavailable; keep public pages usable and let users click Sign in.
      silentCheckSsoFallback: false,
    };
    if (KEYCLOAK_CONFIG.silentCheckSsoRedirectUri) {
      initOptions.silentCheckSsoRedirectUri = KEYCLOAK_CONFIG.silentCheckSsoRedirectUri;
    }

    let cancelled = false;
    (async () => {
      try {
        const initPromise = kc.init(initOptions);
        // Never let an iframe / check-sso hang block the whole app.
        const timeout = new Promise<void>((resolve) => {
          globalThis.setTimeout(resolve, 3_000);
        });
        await Promise.race([initPromise.catch(() => undefined), timeout]);
      } catch {
        // Keycloak unreachable: stay anonymous, public routes still work.
      }
      if (cancelled) return;
      adopt(kc);
      setReady(true);
    })();

    return () => {
      cancelled = true;
      identityAbort.current?.abort();
    };
  }, [adopt, refresh]);

  const setBackendUserId = useCallback((id: string | undefined) => {
    setUser((current) => (current ? { ...current, backendUserId: id } : current));
  }, []);

  const login = useCallback(async (redirectUri?: string) => {
    if (!KEYCLOAK_ENABLED) throw new AuthError("Authentification désactivée.");
    const kc = kcRef.current ?? keycloakInstance();
    if (!kcRef.current) kcRef.current = kc;
    await kc.login({ redirectUri: redirectUri ?? window.location.href });
  }, []);

  const loginWithProvider = useCallback(async (provider: "github" | "google", redirectUri?: string) => {
    if (!KEYCLOAK_ENABLED) throw new AuthError("Authentification désactivée.");
    const kc = kcRef.current ?? keycloakInstance();
    if (!kcRef.current) kcRef.current = kc;
    await kc.login({ redirectUri: redirectUri ?? window.location.href, idpHint: provider });
  }, []);

  const register = useCallback(async (redirectUri?: string) => {
    if (!KEYCLOAK_ENABLED) throw new AuthError("Authentification désactivée.");
    const kc = kcRef.current ?? keycloakInstance();
    if (!kcRef.current) kcRef.current = kc;
    await kc.register({ redirectUri: redirectUri ?? window.location.href });
  }, []);

  const loginWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!KEYCLOAK_ENABLED) throw new AuthError("Authentification désactivée.");
      const tokens = await passwordGrant(email.trim(), password);

      const kc = keycloakInstance();
      const initOptions: KeycloakInitOptions = {
        pkceMethod: "S256",
        checkLoginIframe: false,
        token: tokens["access_token"],
        refreshToken: tokens["refresh_token"],
        idToken: tokens["id_token"],
      };
      try {
        const initPromise = kc.init(initOptions);
        const timeout = new Promise<void>((resolve) => {
          globalThis.setTimeout(resolve, 5_000);
        });
        await Promise.race([initPromise, timeout]);
      } catch {
        throw new AuthError("Session refusée par Keycloak. Réessayez.");
      }
      if (!kc.authenticated) throw new AuthError("Connexion impossible. Réessayez.");
      adopt(kc);
    },
    [adopt],
  );

  const logout = useCallback(async () => {
    const kc = kcRef.current;
    if (!kc) return;
    await kc.logout({ redirectUri: window.location.origin });
  }, []);

  const roles = user?.roles ?? [];

  const hasRole = useCallback(
    (...wanted: AppRole[]) => wanted.some((r) => roles.includes(r)),
    [roles],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      isAuthenticated,
      user,
      roles,
      hasRole,
      setBackendUserId,
      login,
      loginWithProvider,
      register,
      loginWithPassword,
      logout,
      getToken: () => kcRef.current?.token,
      refresh,
    }),
    [ready, isAuthenticated, user, roles, hasRole, setBackendUserId, login, loginWithProvider, register, loginWithPassword, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
