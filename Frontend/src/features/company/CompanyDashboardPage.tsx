import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Table } from "@astryxdesign/core/Table";
import { challengesApi, type Challenge } from "../../api-clients/ms1-challenges";
import { participantsApi } from "../../api-clients/ms2-participants";
import { PageHeader, Stat, Loading, ErrorState, Empty, formatDate, formatMoney } from "../../app/ui";

export function CompanyDashboardPage() {
  const navigate = useNavigate();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, a] = await Promise.all([
        challengesApi.list({ size: 20 }),
        participantsApi.listApplications().catch(() => []),
      ]);
      setChallenges(c.content);
      setApps(Array.isArray(a) ? a : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const publish = async (id: string) => {
    try { await challengesApi.publish(id); await load(); } catch (e: any) { setError(e?.message ?? "Publish failed."); }
  };

  return (
    <Stack gap={6}>
      <PageHeader title="Company dashboard" subtitle="Manage your challenges and review applications." action={{ label: "New challenge", onClick: () => navigate("/company/challenges/new") }} />
      <Grid columns={{ minWidth: 200, max: 4 }} gap={4}>
        <Stat label="Challenges" value={String(challenges.length)} />
        <Stat label="Applications" value={String(apps.length)} />
        <Stat label="Published" value={String(challenges.filter(c => c.status === "PUBLISHED").length)} />
        <Stat label="Drafts" value={String(challenges.filter(c => c.status === "DRAFT").length)} />
      </Grid>
      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Challenges</Heading>
          {!loading && challenges.length === 0 ? <Empty title="No challenges yet" message="Create your first challenge." actionLabel="Create challenge" onAction={() => navigate("/company/challenges/new")} /> : null}
          {challenges.length > 0 ? (
            <Table aria-label="Company challenges">
              <Table.Header>
                <Table.Row>
                  <Table.Head>Title</Table.Head>
                  <Table.Head>Status</Table.Head>
                  <Table.Head>Prize</Table.Head>
                  <Table.Head>Deadline</Table.Head>
                  <Table.Head>Actions</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {challenges.map((c) => (
                  <Table.Row key={c.id}>
                    <Table.Cell><Text type="body">{c.title ?? "—"}</Text></Table.Cell>
                    <Table.Cell><Badge label={c.status ?? "—"} variant={c.status === "PUBLISHED" ? "success" : "warning"} /></Table.Cell>
                    <Table.Cell><Text type="body">{formatMoney(c.prizeAmount, c.currency ?? "EUR")}</Text></Table.Cell>
                    <Table.Cell><Text type="supporting" color="secondary">{formatDate(c.deadline)}</Text></Table.Cell>
                    <Table.Cell>
                      <Stack gap={1} align="center" wrap="wrap">
                        <Button label="Edit" variant="ghost" size="sm" onClick={() => navigate(`/company/challenges/${c.id}/edit`)} />
                        {c.status !== "PUBLISHED" && c.id ? <Button label="Publish" variant="ghost" size="sm" onClick={() => void publish(c.id!)} /> : null}
                        <Button label="Monitor" variant="ghost" size="sm" onClick={() => navigate(`/company/monitoring?challengeId=${c.id}`)} />
                      </Stack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          ) : null}
        </Stack>
      </Card>
    </Stack>
  );
}
