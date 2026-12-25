/**
 * Frontend entry: mounts React + Astryx theme + auth + router.
 */

import "./index.css";

import { useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "./astryx-themes";
import { AuthProvider } from "./core/auth/auth";
import { App } from "./app/App";
import { readStoredThemeMode, storeThemeMode, type ThemeMode } from "./app/theme-mode";
import { ThemeModeContext } from "./app/theme-mode-context";

const elem = document.getElementById("root")!;

function RootApp() {
  const [mode, setMode] = useState<ThemeMode>(() => readStoredThemeMode());
  const onModeChange = (next: ThemeMode) => {
    setMode(next);
    storeThemeMode(next);
  };

  return (
    <ThemeModeContext.Provider value={{ mode, setMode: onModeChange }}>
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <AuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AuthProvider>
      </Theme>
    </ThemeModeContext.Provider>
  );
}

// Note: no StrictMode — keycloak-js init is not idempotent across React's
// development double-effect invocation and would loop the login callback.
type HotData = { root?: Root };
((import.meta.hot.data as HotData).root ??= createRoot(elem)).render(<RootApp />);
