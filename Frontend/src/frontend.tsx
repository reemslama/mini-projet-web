/**
 * Frontend entry: mounts React + Astryx theme + auth + router.
 */

import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./index.css";

import { StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "./astryx-themes";
import { AuthProvider } from "./core/auth/auth";
import { App } from "./app/App";

const elem = document.getElementById("root")!;
const app = (
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]}>
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </Theme>
  </StrictMode>
);

type HotData = { root?: Root };
((import.meta.hot.data as HotData).root ??= createRoot(elem)).render(app);
