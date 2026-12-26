import { useState } from "react";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import { clsx } from "keycloakify/tools/clsx";
import type { PageProps } from "keycloakify/login/pages/PageProps";
import { getKcClsx } from "keycloakify/login/lib/kcClsx";
import type { KcContext } from "../KcContext";
import type { I18n } from "../i18n";
import { useScript } from "keycloakify/login/pages/Login.useScript";

export default function Login(props: PageProps<Extract<KcContext, { pageId: "login.ftl" }>, I18n>) {
    const { kcContext, i18n, doUseDefaultCss, Template, classes } = props;
    const { kcClsx } = getKcClsx({ doUseDefaultCss, classes });

    const {
        social,
        realm,
        url,
        usernameHidden,
        login,
        auth,
        registrationDisabled,
        messagesPerField,
        enableWebAuthnConditionalUI,
        authenticators
    } = kcContext;

    const { msg, msgStr } = i18n;
    const [isLoginButtonDisabled, setIsLoginButtonDisabled] = useState(false);
    const [isPasswordRevealed, setIsPasswordRevealed] = useState(false);

    const webAuthnButtonId = "authenticateWebAuthnButton";
    useScript({ webAuthnButtonId, kcContext, i18n });

    const showSocialProviders = realm.password && social?.providers !== undefined && social.providers.length > 0;

    return (
        <Template
            kcContext={kcContext}
            i18n={i18n}
            doUseDefaultCss={doUseDefaultCss}
            classes={classes}
            displayMessage={!messagesPerField.existsError("username", "password")}
            headerNode={<>Welcome back, builder</>}
            displayInfo={false}
            socialProvidersNode={null}
        >
            <div id="kc-form" className="arene-login-form-wrap">
                <div id="kc-form-wrapper">
                    {showSocialProviders && (
                        <>
                            <div id="kc-social-providers" className="arene-social">
                                <ul className="arene-social-list">
                                    {social!.providers!.map(p => (
                                        <li key={p.alias}>
                                            <a
                                                id={`social-${p.alias}`}
                                                className="arene-social-btn"
                                                href={p.loginUrl}
                                                type="button"
                                            >
                                                {p.iconClasses && <i className={clsx(kcClsx("kcCommonLogoIdP"), p.iconClasses)} aria-hidden="true" />}
                                                <span dangerouslySetInnerHTML={{ __html: kcSanitize(p.displayName) }} />
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="arene-divider" aria-hidden="true">
                                <span className="arene-divider-line" />
                                <span className="arene-divider-text">{msg("identity-provider-login-label")}</span>
                                <span className="arene-divider-line" />
                            </div>
                        </>
                    )}

                    {realm.password && (
                        <form
                            id="kc-form-login"
                            onSubmit={() => {
                                setIsLoginButtonDisabled(true);
                                return true;
                            }}
                            action={url.loginAction}
                            method="post"
                            className="arene-form"
                        >
                            {!usernameHidden && (
                                <div className={kcClsx("kcFormGroupClass")}>
                                    <label htmlFor="username" className={kcClsx("kcLabelClass")}>
                                        {!realm.loginWithEmailAllowed
                                            ? msg("username")
                                            : !realm.registrationEmailAsUsername
                                              ? msg("usernameOrEmail")
                                              : msg("email")}
                                    </label>
                                    <input
                                        tabIndex={2}
                                        id="username"
                                        className={clsx(kcClsx("kcInputClass"), "arene-input")}
                                        name="username"
                                        defaultValue={login.username ?? ""}
                                        type="text"
                                        autoFocus
                                        autoComplete={enableWebAuthnConditionalUI ? "username webauthn" : "username"}
                                        aria-invalid={messagesPerField.existsError("username", "password")}
                                        placeholder="you@example.com"
                                    />
                                    {messagesPerField.existsError("username", "password") && (
                                        <span
                                            id="input-error"
                                            className={kcClsx("kcInputErrorMessageClass")}
                                            aria-live="polite"
                                            dangerouslySetInnerHTML={{
                                                __html: kcSanitize(messagesPerField.getFirstError("username", "password"))
                                            }}
                                        />
                                    )}
                                </div>
                            )}

                            <div className={kcClsx("kcFormGroupClass")}>
                                <label htmlFor="password" className={kcClsx("kcLabelClass")}>
                                    {msg("password")}
                                </label>
                                <div className="arene-password-wrap">
                                    <input
                                        tabIndex={3}
                                        id="password"
                                        className={clsx(kcClsx("kcInputClass"), "arene-input", "arene-input-password")}
                                        name="password"
                                        type={isPasswordRevealed ? "text" : "password"}
                                        autoComplete="current-password"
                                        aria-invalid={messagesPerField.existsError("username", "password")}
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        className="arene-password-toggle"
                                        aria-label={msgStr(isPasswordRevealed ? "hidePassword" : "showPassword")}
                                        aria-controls="password"
                                        onClick={() => setIsPasswordRevealed(v => !v)}
                                        tabIndex={4}
                                    >
                                        {isPasswordRevealed ? (
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                                <line x1="1" y1="1" x2="23" y2="23" />
                                            </svg>
                                        ) : (
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                <circle cx="12" cy="12" r="3" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                                {usernameHidden && messagesPerField.existsError("username", "password") && (
                                    <span
                                        id="input-error"
                                        className={kcClsx("kcInputErrorMessageClass")}
                                        aria-live="polite"
                                        dangerouslySetInnerHTML={{
                                            __html: kcSanitize(messagesPerField.getFirstError("username", "password"))
                                        }}
                                    />
                                )}
                            </div>

                            <div className={clsx(kcClsx("kcFormGroupClass", "kcFormSettingClass"), "arene-form-options")}>
                                <div id="kc-form-options">
                                    {realm.rememberMe && !usernameHidden && (
                                        <div className="checkbox">
                                            <label>
                                                <input
                                                    tabIndex={5}
                                                    id="rememberMe"
                                                    name="rememberMe"
                                                    type="checkbox"
                                                    defaultChecked={!!login.rememberMe}
                                                />{" "}
                                                {msg("rememberMe")}
                                            </label>
                                        </div>
                                    )}
                                </div>
                                <div className={kcClsx("kcFormOptionsWrapperClass")}>
                                    {realm.resetPasswordAllowed && (
                                        <span>
                                            <a tabIndex={6} href={url.loginResetCredentialsUrl} className="arene-forgot-link">
                                                {msg("doForgotPassword")}
                                            </a>
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div id="kc-form-buttons" className={kcClsx("kcFormGroupClass")}>
                                <input type="hidden" id="id-hidden-input" name="credentialId" value={auth.selectedCredential} />
                                <input
                                    tabIndex={7}
                                    disabled={isLoginButtonDisabled}
                                    className={clsx(kcClsx("kcButtonClass", "kcButtonPrimaryClass", "kcButtonBlockClass", "kcButtonLargeClass"), "arene-submit")}
                                    name="login"
                                    id="kc-login"
                                    type="submit"
                                    value={msgStr("doLogIn")}
                                />
                            </div>
                        </form>
                    )}

                    {enableWebAuthnConditionalUI && (
                        <>
                            <form id="webauth" action={url.loginAction} method="post">
                                <input type="hidden" id="clientDataJSON" name="clientDataJSON" />
                                <input type="hidden" id="authenticatorData" name="authenticatorData" />
                                <input type="hidden" id="signature" name="signature" />
                                <input type="hidden" id="credentialId" name="credentialId" />
                                <input type="hidden" id="userHandle" name="userHandle" />
                                <input type="hidden" id="error" name="error" />
                            </form>
                            {authenticators !== undefined && authenticators.authenticators.length !== 0 && (
                                <form id="authn_select" className={kcClsx("kcFormClass")}>
                                    {authenticators.authenticators.map((authenticator, i) => (
                                        <input key={i} type="hidden" name="authn_use_chk" readOnly value={authenticator.credentialId} />
                                    ))}
                                </form>
                            )}
                            <input
                                id={webAuthnButtonId}
                                type="button"
                                className={kcClsx("kcButtonClass", "kcButtonDefaultClass", "kcButtonBlockClass", "kcButtonLargeClass")}
                                value={msgStr("passkey-doAuthenticate")}
                            />
                        </>
                    )}

                    {realm.password && realm.registrationAllowed && !registrationDisabled && (
                        <div id="kc-registration-container" className="arene-register">
                            <div id="kc-registration">
                                <span>{msg("noAccount")}</span>{" "}
                                <a tabIndex={8} href={url.registrationUrl}>
                                    {msg("doRegister")}
                                </a>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Template>
    );
}
