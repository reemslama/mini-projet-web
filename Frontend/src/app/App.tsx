import { Navigate, Route, Routes } from "react-router-dom";
import { PublicShell, AppShell } from "./layouts";
import { RequireAuth, RequireRole } from "../core/auth/guards";

import { LandingPage } from "../features/public/LandingPage";
import { ChallengesPage } from "../features/public/ChallengesPage";
import { ChallengeDetailPage } from "../features/public/ChallengeDetailPage";
import { LeaderboardPage } from "../features/public/LeaderboardPage";

import { ProfilePage } from "../features/shared/ProfilePage";
import { ReputationPage } from "../features/shared/ReputationPage";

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

import { AdminPage } from "../features/admin/AdminPage";
import { ForbiddenPage, NotFoundPage, ServerErrorPage } from "../features/shared/ErrorPages";

export function App() {
  return (
    <Routes>
      <Route element={<PublicShell />}>
        <Route index element={<LandingPage />} />
        <Route path="challenges" element={<ChallengesPage />} />
        <Route path="challenges/:id" element={<ChallengeDetailPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
      </Route>

      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route path="profile" element={<ProfilePage />} />
        <Route path="reputation/:id" element={<ReputationPage />} />

        <Route path="dev" element={<RequireRole roles={["DEVELOPER"]}><DevDashboardPage /></RequireRole>} />
        <Route path="dev/registrations" element={<RequireRole roles={["DEVELOPER"]}><RegistrationsPage /></RequireRole>} />
        <Route path="dev/teams" element={<RequireRole roles={["DEVELOPER"]}><TeamsPage /></RequireRole>} />
        <Route path="dev/submissions/new" element={<RequireRole roles={["DEVELOPER"]}><SubmissionNewPage /></RequireRole>} />
        <Route path="dev/submissions/:id" element={<RequireRole roles={["DEVELOPER"]}><SubmissionDetailPage /></RequireRole>} />

        <Route path="company" element={<RequireRole roles={["COMPANY"]}><CompanyDashboardPage /></RequireRole>} />
        <Route path="company/challenges/new" element={<RequireRole roles={["COMPANY"]}><ChallengeEditorPage mode="new" /></RequireRole>} />
        <Route path="company/challenges/:id/edit" element={<RequireRole roles={["COMPANY"]}><ChallengeEditorPage mode="edit" /></RequireRole>} />
        <Route path="company/monitoring" element={<RequireRole roles={["COMPANY"]}><MonitoringPage /></RequireRole>} />

        <Route path="expert" element={<RequireRole roles={["EXPERT"]}><ExpertQueuePage /></RequireRole>} />
        <Route path="expert/review/:id" element={<RequireRole roles={["EXPERT"]}><ReviewPage /></RequireRole>} />
        <Route path="expert/leaderboard" element={<RequireRole roles={["EXPERT"]}><ExpertLeaderboardPage /></RequireRole>} />

        <Route path="admin" element={<RequireRole roles={["ADMIN"]}><AdminPage /></RequireRole>} />
      </Route>

      <Route path="forbidden" element={<ForbiddenPage />} />
      <Route path="500" element={<ServerErrorPage />} />
      <Route path="404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
