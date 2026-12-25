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

interface AuthContextValue {
  ready: boolean;
  isAuthenticated: boolean;
  user: AuthUser | null;
  roles: AppRole[];
  hasRole: (...roles: AppRole[]) => boolean;
  setBackendUserId: (id: string | undefined) => void;
  login: (redirectUri?: string) => Promise<void>;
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
  // ADMIN inherits all roles
  if (mapped.includes("ADMIN")) {
    for (const r of ["DEVELOPER", "COMPANY", "EXPERT"] as AppRole[]) {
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

    const kc = new Keycloak({
      url: KEYCLOAK_CONFIG.url,
      realm: KEYCLOAK_CONFIG.realm,
      clientId: KEYCLOAK_CONFIG.clientId,
    });
    kcRef.current = kc;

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
        await kc.init(initOptions);
      } catch {
        // Keycloak unreachable: stay anonymous, public routes still work.
      }
      if (cancelled) return;
      syncFromKeycloak();
      setReady(true);
    })();

    kc.onAuthSuccess = () => syncFromKeycloak();
    kc.onAuthRefreshSuccess = () => syncFromKeycloak();
    kc.onAuthLogout = () => {
      setIsAuthenticated(false);
      setUser(null);
    };

    return () => {
      cancelled = true;
      identityAbort.current?.abort();
    };
  }, [refresh, syncFromKeycloak]);

  const setBackendUserId = useCallback((id: string | undefined) => {
    setUser((current) => (current ? { ...current, backendUserId: id } : current));
  }, []);

  const login = useCallback(async (redirectUri?: string) => {
    const kc = kcRef.current;
    if (!kc) return;
    await kc.login({ redirectUri: redirectUri ?? window.location.href });
  }, []);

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
      logout,
      getToken: () => kcRef.current?.token,
      refresh,
    }),
    [ready, isAuthenticated, user, roles, hasRole, setBackendUserId, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
