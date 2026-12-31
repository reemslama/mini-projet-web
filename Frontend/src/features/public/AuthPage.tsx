/**
 * Sign-in / sign-up screen — same-page auth (no redirect to Keycloak registration).
 * Sign-in uses Keycloak password grant. Sign-up creates the Keycloak account + MS2
 * participant profile via the backend, then signs in automatically.
 */

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthError, useAuth } from "../../core/auth/auth";
import { workspaceHome } from "../../app/layouts";
import { BrandLogo } from "../../app/BrandLogo";
import { Button } from "../../app/ui";
import { participantsApi } from "../../api-clients/ms2-participants";
import { KEYCLOAK_CONFIG } from "../../core/config/environment";

export function AuthPage() {
  const { ready, isAuthenticated, user, roles, loginWithPassword, loginWithProvider } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnUrl = searchParams.get("returnUrl");

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [pseudo, setPseudo] = useState("");
  const [intendedRole, setIntendedRole] = useState<"DEVELOPER" | "COMPANY">("DEVELOPER");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [idpNote, setIdpNote] = useState<string | null>(null);

  useEffect(() => {
    if (!ready || !isAuthenticated) return;
    const target =
      returnUrl && returnUrl.startsWith("/") && !returnUrl.startsWith("//")
        ? returnUrl
        : workspaceHome(roles);
    navigate(target, { replace: true });
  }, [ready, isAuthenticated, user, roles, navigate, returnUrl]);

  const submitSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      sessionStorage.setItem("arene.intendedRole", intendedRole);
      await loginWithPassword(email, password);
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Connexion impossible. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitSignUp = async () => {
    setError(null);
    const cleanEmail = email.trim();
    const cleanPrenom = prenom.trim();
    const cleanNom = nom.trim();
    const cleanPseudo = pseudo.trim() || cleanEmail.split("@")[0] || cleanEmail;

    if (!cleanPrenom || !cleanNom || !cleanEmail || !cleanPseudo || !password) {
      setError("Renseignez prénom, nom, pseudo, e-mail et mot de passe.");
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setSubmitting(true);
    try {
      sessionStorage.setItem("arene.intendedRole", intendedRole);
      await participantsApi.register({
        prenom: cleanPrenom,
        nom: cleanNom,
        email: cleanEmail,
        pseudo: cleanPseudo,
        password,
        role: intendedRole,
      });
      await loginWithPassword(cleanEmail, password);
    } catch (err) {
      const message =
        err instanceof AuthError
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Inscription impossible. Réessayez.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="frame auth-card">
        <div className="auth-brand">
          <BrandLogo size={36} className="brand-logo" />
          <span>Arène</span>
        </div>

        <div className="seg" role="tablist" aria-label="Mode" style={{ width: "max-content" }}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signin"}
            onClick={() => { setMode("signin"); setError(null); }}
          >
            Se connecter
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => { setMode("signup"); setError(null); }}
          >
            Créer un compte
          </button>
        </div>

        <div className="auth-social">
          <button
            type="button"
            className="btn btn-secondary social"
            onClick={() => {
              setError(null);
              setIdpNote(null);
              void loginWithProvider("github").catch((err) =>
                setError(err instanceof AuthError ? err.message : "Connexion GitHub impossible."),
              );
            }}
          >
            <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
              <path
                fill="#1b1b1b"
                d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.08-2.7-1.08-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.67.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.96 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.08-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
              />
            </svg>
            Continuer avec GitHub
          </button>
          <button
            type="button"
            className="btn btn-secondary social"
            onClick={() => {
              setError(null);
              setIdpNote(null);
              void loginWithProvider("google").catch((err) =>
                setError(err instanceof AuthError ? err.message : "Connexion Google impossible."),
              );
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z" />
              <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.01-2.33Z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z" />
            </svg>
            Continuer avec Google
          </button>
        </div>

        <div className="or">
          <span>ou avec votre e-mail</span>
        </div>

        {error ? (
          <div className="note err" role="alert">
            <b>{mode === "signup" ? "Inscription impossible" : "Connexion impossible"}</b> {error}
          </div>
        ) : null}
        {idpNote ? (
          <div className="note info" role="status">
            <b>À noter</b> {idpNote}
          </div>
        ) : null}

        {mode === "signup" ? (
          <div className="grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="field">
              <label htmlFor="prenom">Prénom</label>
              <input id="prenom" className="input" value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" />
            </div>
            <div className="field">
              <label htmlFor="nom">Nom</label>
              <input id="nom" className="input" value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="family-name" />
            </div>
          </div>
        ) : null}

        {mode === "signup" ? (
          <div className="field">
            <label htmlFor="pseudo">Pseudo public</label>
            <input id="pseudo" className="input" value={pseudo} onChange={(e) => setPseudo(e.target.value)} placeholder="ex. dev_amine" autoComplete="nickname" />
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="em">Adresse e-mail</label>
          <input
            id="em"
            className="input"
            type="email"
            value={email}
            placeholder="vous@exemple.fr"
            autoComplete="email"
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div className="field">
          <div className="between" style={{ flexWrap: "nowrap" }}>
            <label htmlFor="pw">Mot de passe</label>
            {mode === "signin" ? (
              <a
                href={`${KEYCLOAK_CONFIG.url}/realms/${KEYCLOAK_CONFIG.realm}/login-actions/reset-credentials?client_id=${encodeURIComponent(KEYCLOAK_CONFIG.clientId)}`}
                className="small auth-link"
              >
                Mot de passe oublié ?
              </a>
            ) : null}
          </div>
          <input
            id="pw"
            className="input"
            type="password"
            value={password}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void (mode === "signup" ? submitSignUp() : submitSignIn());
            }}
          />
        </div>

        {mode === "signup" ? (
          <div className="field">
            <span style={{ fontWeight: 500 }}>Je suis</span>
            <div className="role-pick">
              <button
                type="button"
                className={`rp ${intendedRole === "DEVELOPER" ? "on" : ""}`}
                aria-pressed={intendedRole === "DEVELOPER"}
                onClick={() => setIntendedRole("DEVELOPER")}
              >
                <b>Développeur</b>
                <span className="small">Participer et soumettre</span>
              </button>
              <button
                type="button"
                className={`rp ${intendedRole === "COMPANY" ? "on" : ""}`}
                aria-pressed={intendedRole === "COMPANY"}
                onClick={() => setIntendedRole("COMPANY")}
              >
                <b>Entreprise</b>
                <span className="small">Publier des défis</span>
              </button>
            </div>
            <div className="small">Le rôle développeur est attribué par défaut pour participer aux défis.</div>
          </div>
        ) : null}

        {mode === "signin" ? (
          <Button
            label="Se connecter"
            variant="primary"
            size="lg"
            className="btn-block"
            isBusy={submitting}
            clickAction={() => void submitSignIn()}
          />
        ) : (
          <Button
            label="Créer mon compte"
            variant="primary"
            size="lg"
            className="btn-block"
            isBusy={submitting}
            clickAction={() => void submitSignUp()}
          />
        )}

        {mode === "signup" ? (
          <div className="small">
            En créant un compte, vous acceptez les règles des défis et la politique de confidentialité.
          </div>
        ) : (
          <div className="small">
            Pas encore de compte ?{" "}
            <a
              href="#register"
              className="auth-link"
              onClick={(event) => {
                event.preventDefault();
                setMode("signup");
                setError(null);
              }}
            >
              Créer un compte
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
