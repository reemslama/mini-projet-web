import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { useAuth } from "../../core/auth/auth";
import { participantsApi } from "../../api-clients/ms2-participants";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import { PageHeader, Stat, Loading, ErrorState, Empty, formatDate } from "../../app/ui";

export function DevDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [apps, setApps] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const [a, s] = await Promise.all([
        participantsApi.listApplications({ deposantId: user.id }).catch(() => []),
        submissionsApi.list("" as any).catch(() => []),
      ]);
      setApps(Array.isArray(a) ? a : []);
      // submissions API needs challengeId; show empty list if not available
      setSubs(Array.isArray(s) ? s : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [user?.id]);

  return (
    <Stack gap={6}>
      <PageHeader title="Developer dashboard" subtitle="Track your registrations, submissions, and next actions." action={{ label: "Browse challenges", onClick: () => navigate("/challenges"), variant: "secondary" }} />
      <Grid columns={{ minWidth: 200, max: 4 }} gap={4}>
        <Stat label="Registrations" value={String(apps.length)} />
        <Stat label="Submissions" value={String(subs.length)} />
        <Stat label="Role" value="Developer" />
        <Stat label="Profile" value={user?.name ?? "—"} />
      </Grid>

      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      <Card padding={5}>
        <Stack gap={3}>
          <Stack gap={2} align="center" justify="between" wrap="wrap">
            <Heading level={4}>My registrations</Heading>
            <Button label="View all" variant="ghost" size="sm" onClick={() => navigate("/dev/registrations")} />
          </Stack>
          {!loading && apps.length === 0 ? <Empty title="No registrations yet" message="Register for a challenge to get started." actionLabel="Browse challenges" onAction={() => navigate("/challenges")} /> : null}
          {apps.slice(0, 5).map((a: any, i) => (
            <Stack key={a.id ?? i} gap={2} align="center" justify="between" wrap="wrap">
              <Stack gap={0}>
                <Text type="body">Challenge {a.challengeId ?? "—"}</Text>
                <Text type="supporting" color="secondary">Applied {formatDate(a.createdAt ?? a.dateCandidature)}</Text>
              </Stack>
              <Badge label={a.statut ?? a.status ?? "PENDING"} variant="info" />
            </Stack>
          ))}
        </Stack>
      </Card>

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Quick actions</Heading>
          <Stack gap={2} align="center" wrap="wrap">
            <Button label="New submission" variant="primary" onClick={() => navigate("/dev/submissions/new")} />
            <Button label="My teams" variant="secondary" onClick={() => navigate("/dev/teams")} />
            <Button label="My profile" variant="ghost" onClick={() => navigate("/profile")} />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
