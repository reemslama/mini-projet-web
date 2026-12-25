import { useEffect, type ReactNode } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AstryxLinkProvider, PublicLayout, WorkspaceLayout } from "./layouts";
import { RequireAuth, RequireRole } from "../core/auth/guards";
import { useAuth } from "../core/auth/auth";
import { LandingPage } from "../features/public/LandingPage";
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
import { ForbiddenPage, ServerErrorPage, NotFoundPage } from "../features/shared/ErrorPages";

function Public({ children }: { children: ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}

function Workspace({ children }: { children: ReactNode }) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}

/** After login, send the user back to the guarded route they originally asked for. */
function ReturnUrlRedirect() {
  const { ready, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready || !isAuthenticated) return;
    const params = new URLSearchParams(location.search);
    const target = params.get("returnUrl");
    if (target && target.startsWith("/") && !target.startsWith("//")) {
      navigate(target, { replace: true });
    }
  }, [ready, isAuthenticated, location.search, navigate]);
  return null;
}

export function App() {
  return (
    <AstryxLinkProvider>
      <ReturnUrlRedirect />
      <Routes>
        <Route path="/" element={<Public><LandingPage /></Public>} />
        <Route path="/challenges" element={<Public><ChallengesPage /></Public>} />
        <Route path="/challenges/:id" element={<Public><ChallengeDetailPage /></Public>} />
        <Route path="/leaderboard" element={<Public><LeaderboardPage /></Public>} />

        <Route path="/dev" element={<RequireRole roles={["DEVELOPER"]}><Workspace><DevDashboardPage /></Workspace></RequireRole>} />
        <Route path="/dev/registrations" element={<RequireRole roles={["DEVELOPER"]}><Workspace><RegistrationsPage /></Workspace></RequireRole>} />
        <Route path="/dev/teams" element={<RequireRole roles={["DEVELOPER"]}><Workspace><TeamsPage /></Workspace></RequireRole>} />
        <Route path="/dev/submissions/new" element={<RequireRole roles={["DEVELOPER"]}><Workspace><SubmissionNewPage /></Workspace></RequireRole>} />
        <Route path="/dev/submissions/:id" element={<RequireRole roles={["DEVELOPER"]}><Workspace><SubmissionDetailPage /></Workspace></RequireRole>} />

        <Route path="/company" element={<RequireRole roles={["COMPANY"]}><Workspace><CompanyDashboardPage /></Workspace></RequireRole>} />
        <Route path="/company/challenges/new" element={<RequireRole roles={["COMPANY"]}><Workspace><ChallengeEditorPage /></Workspace></RequireRole>} />
        <Route path="/company/challenges/:id/edit" element={<RequireRole roles={["COMPANY"]}><Workspace><ChallengeEditorPage /></Workspace></RequireRole>} />
        <Route path="/company/monitoring" element={<RequireRole roles={["COMPANY"]}><Workspace><MonitoringPage /></Workspace></RequireRole>} />

        <Route path="/expert" element={<RequireRole roles={["EXPERT"]}><Workspace><ExpertQueuePage /></Workspace></RequireRole>} />
        <Route path="/expert/review/:id" element={<RequireRole roles={["EXPERT"]}><Workspace><ReviewPage /></Workspace></RequireRole>} />
        <Route path="/expert/leaderboard" element={<RequireRole roles={["EXPERT"]}><Workspace><ExpertLeaderboardPage /></Workspace></RequireRole>} />

        <Route path="/profile" element={<RequireAuth><Workspace><ProfilePage /></Workspace></RequireAuth>} />
        <Route path="/reputation/:id" element={<RequireAuth><Workspace><ReputationPage /></Workspace></RequireAuth>} />
        <Route path="/admin" element={<RequireRole roles={["ADMIN"]}><Workspace><AdminPage /></Workspace></RequireRole>} />

        <Route path="/forbidden" element={<Public><ForbiddenPage /></Public>} />
        <Route path="/500" element={<Public><ServerErrorPage /></Public>} />
        <Route path="*" element={<Public><NotFoundPage /></Public>} />
      </Routes>
    </AstryxLinkProvider>
  );
}
