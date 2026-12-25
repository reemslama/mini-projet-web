/**
 * Best-effort mapping between a Keycloak identity and an MS2 participant record.
 * MS2 does not expose a keycloakId column, so we match email, pseudo, or full name.
 */

import { participantsApi, type Utilisateur } from "../../api-clients/ms2-participants";
import type { AuthUser } from "../models/arena.models";

const normalize = (value: string | undefined): string =>
  (value ?? "").trim().toLowerCase();

export function matchBackendUser(
  user: Pick<AuthUser, "username" | "name" | "email">,
  candidates: Utilisateur[],
): Utilisateur | null {
  const email = normalize(user.email);
  const username = normalize(user.username);
  const name = normalize(user.name);

  return (
    candidates.find((c) => normalize(c.email) === email && email.length > 0) ??
    candidates.find((c) => normalize(c.pseudo) === username && username.length > 0) ??
    candidates.find((c) => normalize(c.nomComplet) === name && name.length > 0) ??
    null
  );
}

export async function resolveBackendUser(
  user: Pick<AuthUser, "username" | "name" | "email">,
  signal?: AbortSignal,
): Promise<Utilisateur | null> {
  const candidates = await participantsApi.listUsers();
  if (signal?.aborted) return null;
  return matchBackendUser(user, candidates);
}
