/**
 * Frontend entry: mounts React + auth + router on the Arène design system.
 */

import "./index.css";

import { createRoot, type Root } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./core/auth/auth";
import { App } from "./app/App";

const elem = document.getElementById("root")!;

function RootApp() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  );
}

// Note: no StrictMode — keycloak-js init is not idempotent across React's
// development double-effect invocation and would loop the login callback.
type HotData = { root?: Root };
((import.meta.hot.data as HotData).root ??= createRoot(elem)).render(<RootApp />);
