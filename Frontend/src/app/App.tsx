import { type ReactNode } from "react";
import { Route, Routes } from "react-router-dom";
import { AppLayout, MarketingLayout } from "./layouts";
import { RequireAuth, RequireRole } from "../core/auth/guards";
import { LandingPage } from "../features/public/LandingPage";
import { AuthPage } from "../features/public/AuthPage";
import { McpDocsPage } from "../features/public/McpDocsPage";
import { ChallengesPage } from "../features/public/ChallengesPage";
import { ChallengeDetailPage } from "../features/public/ChallengeDetailPage";
import { LeaderboardPage } from "../features/public/LeaderboardPage";
import { DevDashboardPage } from "../features/developer/DevDashboardPage";
import { RegistrationsPage } from "../features/developer/RegistrationsPage";
import { TeamsPage } from "../features/developer/TeamsPage";
import { SubmissionNewPage } from "../features/developer/SubmissionNewPage";
import { SubmissionDetailPage } from "../features/developer/SubmissionDetailPage";
import { CompanyDashboardPage } from "../features/company/CompanyDashboardPage";
import { ChallengeEditorPage } from "../features/company/ChallengeEditorPage";
import { MonitoringPage } from "../features/company/MonitoringPage";
import { ExpertQueuePage } from "../features/expert/ExpertQueuePage";
import { ReviewPage } from "../features/expert/ReviewPage";
import { ExpertLeaderboardPage } from "../features/expert/ExpertLeaderboardPage";
import { ProfilePage } from "../features/shared/ProfilePage";
import { ReputationPage } from "../features/shared/ReputationPage";
import { AdminPage } from "../features/admin/AdminPage";
import {
  ForbiddenPage,
  ServerErrorPage,
  NotFoundPage,
} from "../features/shared/ErrorPages";

/** Every screen except the landing page lives inside the shared shell. */
function Shell({
  children,
  crumb,
  primaryAction,
}: {
  children: ReactNode;
  crumb?: string;
  primaryAction?: { label: string; href: string };
}) {
  return (
    <AppLayout crumb={crumb} primaryAction={primaryAction}>
      {children}
    </AppLayout>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<MarketingLayout><LandingPage /></MarketingLayout>} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/docs/mcp" element={<Shell crumb="Documentation · MCP"><McpDocsPage /></Shell>} />

      <Route
        path="/challenges"
        element={
          <RequireAuth>
            <Shell crumb="Marketplace"><ChallengesPage /></Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/challenges/:id"
        element={
          <RequireAuth>
            <Shell crumb="Marketplace · défi"><ChallengeDetailPage /></Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/leaderboard"
        element={
          <RequireAuth>
            <Shell crumb="Classement"><LeaderboardPage /></Shell>
          </RequireAuth>
        }
      />

      <Route
        path="/dev"
        element={
          <RequireRole roles={["DEVELOPER"]}>
            <Shell crumb="Développeur · tableau de bord"><DevDashboardPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/dev/registrations"
        element={
          <RequireRole roles={["DEVELOPER"]}>
            <Shell crumb="Développeur · inscriptions"><RegistrationsPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/dev/teams"
        element={
          <RequireRole roles={["DEVELOPER"]}>
            <Shell crumb="Développeur · équipe"><TeamsPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/dev/submissions/new"
        element={
          <RequireRole roles={["DEVELOPER"]}>
            <Shell crumb="Développeur · nouvelle soumission"><SubmissionNewPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/dev/submissions/:id"
        element={
          <RequireRole roles={["DEVELOPER"]}>
            <Shell crumb="Développeur · soumission"><SubmissionDetailPage /></Shell>
          </RequireRole>
        }
      />

      <Route
        path="/company"
        element={
          <RequireRole roles={["COMPANY"]}>
            <Shell crumb="Entreprise · vue d'ensemble"><CompanyDashboardPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/company/challenges/new"
        element={
          <RequireRole roles={["COMPANY"]}>
            <Shell crumb="Entreprise · nouveau défi"><ChallengeEditorPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/company/challenges/:id/edit"
        element={
          <RequireRole roles={["COMPANY"]}>
            <Shell crumb="Entreprise · modifier le défi"><ChallengeEditorPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/company/monitoring"
        element={
          <RequireRole roles={["COMPANY"]}>
            <Shell crumb="Entreprise · monitoring"><MonitoringPage /></Shell>
          </RequireRole>
        }
      />

      <Route
        path="/expert"
        element={
          <RequireRole roles={["EXPERT"]}>
            <Shell crumb="Jury · file d'évaluation"><ExpertQueuePage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/expert/review/:id"
        element={
          <RequireRole roles={["EXPERT"]}>
            <Shell crumb="Jury · évaluation"><ReviewPage /></Shell>
          </RequireRole>
        }
      />
      <Route
        path="/expert/leaderboard"
        element={
          <RequireRole roles={["EXPERT"]}>
            <Shell crumb="Jury · classement"><ExpertLeaderboardPage /></Shell>
          </RequireRole>
        }
      />

      <Route
        path="/profile"
        element={
          <RequireAuth>
            <Shell crumb="Compte · profil"><ProfilePage /></Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/reputation/:id"
        element={
          <RequireAuth>
            <Shell crumb="Compte · réputation"><ReputationPage /></Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireRole roles={["ADMIN"]}>
            <Shell crumb="Administration"><AdminPage /></Shell>
          </RequireRole>
        }
      />

      <Route path="/forbidden" element={<Shell crumb="Accès refusé"><ForbiddenPage /></Shell>} />
      <Route path="/500" element={<Shell crumb="Erreur serveur"><ServerErrorPage /></Shell>} />
      <Route path="*" element={<Shell crumb="Introuvable"><NotFoundPage /></Shell>} />
    </Routes>
  );
}
