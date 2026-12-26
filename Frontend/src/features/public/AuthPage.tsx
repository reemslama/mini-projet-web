/**
 * Sign-in / sign-up screen — design: Frontend/docs/Canva-design/auth.html.
 *
 * Primary path stays in-app via the Keycloak password grant; "Créer un compte"
 * hands off to the Keycloak registration page. GitHub/Google identity
 * providers are not configured in the realm yet, so those buttons explain
 * that instead of pretending to work.
 */

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthError, useAuth } from "../../core/auth/auth";
import { workspaceHome } from "../../app/layouts";
import { useAsyncData } from "../../app/view-state";
import { challengesApi } from "../../api-clients/ms1-challenges";
import { Button, Text } from "../../app/ui";

function BrandRow() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 16 16">
          <path d="M2 13 8 2l6 11" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="8" cy="10" r="1.6" fill="#fff" />
        </svg>
      </span>
      Arène
    </div>
  );
}

function WhyAccountSide() {
  const challenges = useAsyncData(
    () => challengesApi.list({ status: "PUBLISHED", size: 100, page: 0 }),
    [],
  );

  const openCount =
    challenges.status === "ready" ? challenges.data.totalElements : null;

  return (
    <aside className="auth-side">
      <div className="frame" style={{ display: "grid", gap: 14, alignContent: "start" }}>
        <span className="eyebrow">Pourquoi un compte</span>
        <h3>Vos résultats vous suivent</h3>
        <p className="small">
          Chaque soumission est figée sur un commit et évaluée. Votre score, vos badges et votre
          classement sont liés à ce que vous avez réellement livré.
        </p>
        <div className="between">
          <span className="small">Défis ouverts</span>
          <span className="mono">{openCount === null ? "—" : openCount}</span>
        </div>
      </div>
      <div className="note info">
        <b>Connexion par GitHub</b> Votre dépôt et votre identité GitHub sont utilisés pour
        vérifier vos soumissions. Nous ne demandons que les accès nécessaires.
      </div>
    </aside>
  );
}

export function AuthPage() {
  const { ready, isAuthenticated, user, roles, loginWithPassword, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnUrl = searchParams.get("returnUrl");

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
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

  const submit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      sessionStorage.setItem("arene.intendedRole", intendedRole);
      await loginWithPassword(email, password);
      // navigation happens in the effect above once auth flips
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Connexion impossible. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page marketing">
      <div className="top">
        <BrandRow />
      </div>

      <section>
        <div className="scr-head">
          <div className="eyebrow">Public · accès</div>
          <h1>{mode === "signin" ? "Connexion" : "Créer un compte"}</h1>
          <p className="muted">
            {mode === "signin"
              ? "Connectez-vous pour soumettre, noter ou gérer vos défis."
              : "Rejoignez Arène pour participer aux défis ou publier les vôtres."}
          </p>
        </div>

        <div className="auth">
          <div className="frame auth-card">
            <div className="seg" role="tablist" aria-label="Mode" style={{ width: "max-content" }}>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => setMode("signin")}
              >
                Se connecter
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => setMode("signup")}
              >
                Créer un compte
              </button>
            </div>

            <div className="auth-social">
              <button
                type="button"
                className="btn btn-secondary social"
                onClick={() =>
                  setIdpNote(
                    "Le fournisseur GitHub n'est pas encore configuré dans le realm Keycloak. Utilisez l'e-mail et le mot de passe.",
                  )
                }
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
                onClick={() =>
                  setIdpNote(
                    "Le fournisseur Google n'est pas encore configuré dans le realm Keycloak. Utilisez l'e-mail et le mot de passe.",
                  )
                }
              >
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
                  />
                  <path
                    fill="#34A853"
                    d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.01-2.33Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
                  />
                </svg>
                Continuer avec Google
              </button>
            </div>

            <div className="or">
              <span>ou avec votre e-mail</span>
            </div>

            {error ? (
              <div className="note err" role="alert">
                <b>Connexion impossible</b> {error}
              </div>
            ) : null}
            {idpNote ? (
              <div className="note info" role="status">
                <b>À noter</b> {idpNote}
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

            {mode === "signup" ? (
              <div className="field">
                <label htmlFor="nm">Nom affiché</label>
                <input
                  id="nm"
                  className="input"
                  type="text"
                  value={name}
                  placeholder="Comment les autres builders vous verront"
                  autoComplete="name"
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
            ) : null}

            <div className="field">
              <div className="between" style={{ flexWrap: "nowrap" }}>
                <label htmlFor="pw">Mot de passe</label>
                <a href="#forgot" className="small auth-link" onClick={(event) => event.preventDefault()}>
                  Mot de passe oublié ?
                </a>
              </div>
              <input
                id="pw"
                className="input"
                type="password"
                value={password}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                onChange={(event) => setPassword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void submit();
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
              </div>
            ) : null}

            {mode === "signin" ? (
              <Button
                label="Se connecter"
                variant="primary"
                size="lg"
                className="btn-block"
                isBusy={submitting}
                clickAction={() => void submit()}
              />
            ) : (
              <Button
                label="Créer un compte"
                variant="primary"
                size="lg"
                className="btn-block"
                isBusy={submitting}
                clickAction={() => {
                  setSubmitting(true);
                  register(window.location.href)
                    .catch((err) => {
                      setError(
                        err instanceof AuthError ? err.message : "Inscription impossible pour le moment.",
                      );
                      setSubmitting(false);
                    });
                }}
              />
            )}

            {mode === "signup" ? (
              <div className="small">
                En créant un compte, vous acceptez les règles des défis et la politique de
                confidentialité.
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
                  }}
                >
                  Créer un compte
                </a>
              </div>
            )}
          </div>

          <WhyAccountSide />
        </div>
      </section>

      <Text className="hidden" type="supporting">
        {name}
      </Text>
    </div>
  );
}
