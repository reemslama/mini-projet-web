/**
 * Frontend entry: mounts React + Astryx theme + auth + router.
 */

import "./index.css";

import { createRoot, type Root } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "./astryx-themes";
import { AuthProvider } from "./core/auth/auth";
import { App } from "./app/App";

const elem = document.getElementById("root")!;
// Note: no StrictMode — keycloak-js init is not idempotent across React's
// development double-effect invocation and would loop the login callback.
const app = (
  <Theme theme={themes[defaultThemeSlug]}>
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </Theme>
);

type HotData = { root?: Root };
((import.meta.hot.data as HotData).root ??= createRoot(elem)).render(app);
