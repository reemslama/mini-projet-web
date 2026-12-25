import { describe, expect, it } from "bun:test";

import type { Utilisateur } from "../../api-clients/ms2-participants";
import { matchBackendUser } from "./identity";

function candidate(overrides: Partial<Utilisateur> & { id: string }): Utilisateur {
  return {
    prenom: "Ada",
    nom: "Lovelace",
    email: `${overrides.id}@example.com`,
    pseudo: overrides.id,
    ...overrides,
  };
}

describe("matchBackendUser", () => {
  it("matches by email first, even when pseudo/name match other candidates", () => {
    const byEmail = candidate({ id: "u-email", email: "ada@example.com" });
    const byPseudo = candidate({ id: "u-pseudo", pseudo: "ada" });
    const byName = candidate({ id: "u-name", nomComplet: "Ada Lovelace" });

    const result = matchBackendUser(
      { email: "ada@example.com", username: "ada", name: "Ada Lovelace" },
      [byPseudo, byName, byEmail],
    );

    expect(result).toBe(byEmail);
  });

  it("matches email case-insensitively and trims whitespace", () => {
    const target = candidate({ id: "u-email", email: "Ada@Example.com" });

    const result = matchBackendUser(
      { email: "  ada@example.com  ", username: "other", name: "Other" },
      [target],
    );

    expect(result).toBe(target);
  });

  it("falls back to pseudo vs username when email does not match", () => {
    const target = candidate({ id: "u-pseudo", pseudo: "AdaDev", email: "different@example.com" });

    const result = matchBackendUser(
      { email: "ada@example.com", username: "adadev", name: "Ada Lovelace" },
      [target],
    );

    expect(result).toBe(target);
  });

  it("falls back to nomComplet vs name when email and pseudo do not match", () => {
    const target = candidate({
      id: "u-name",
      email: "different@example.com",
      pseudo: "different",
      nomComplet: "Ada Lovelace",
    });

    const result = matchBackendUser(
      { email: "ada@example.com", username: "ada", name: "  ada lovelace " },
      [target],
    );

    expect(result).toBe(target);
  });

  it("returns null when nothing matches", () => {
    const other = candidate({
      id: "u-other",
      email: "grace@example.com",
      pseudo: "grace",
      nomComplet: "Grace Hopper",
    });

    const result = matchBackendUser(
      { email: "ada@example.com", username: "ada", name: "Ada Lovelace" },
      [other],
    );

    expect(result).toBeNull();
  });

  it("returns null for an empty candidate list", () => {
    expect(
      matchBackendUser({ email: "ada@example.com", username: "ada", name: "Ada Lovelace" }, []),
    ).toBeNull();
  });

  it("does not match empty identity values against candidates with missing fields", () => {
    const blank = candidate({
      id: "u-blank",
      email: "",
      pseudo: "  ",
      nomComplet: undefined,
    });

    const result = matchBackendUser({ email: undefined, username: "", name: "   " }, [blank]);

    expect(result).toBeNull();
  });
});
