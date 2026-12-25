import { useEffect, useState } from "react";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Table } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { challengesApi, type Challenge } from "../../api-clients/ms1-challenges";
import { participantsApi } from "../../api-clients/ms2-participants";
import { PageHeader, Stat, Loading, ErrorState, Empty } from "../../app/ui";

export function AdminPage() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, u] = await Promise.all([
        challengesApi.list({ size: 50 }),
        participantsApi.listUsers().catch(() => []),
      ]);
      setChallenges(c.content);
      setUsers(Array.isArray(u) ? u : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  return (
    <Stack gap={6}>
      <PageHeader title="Admin overview" subtitle="Platform-wide visibility into challenges and users." action={{ label: "Refresh", onClick: () => void load(), variant: "secondary" }} />
      <Grid columns={{ minWidth: 200, max: 4 }} gap={4}>
        <Stat label="Challenges" value={String(challenges.length)} />
        <Stat label="Users" value={String(users.length)} />
        <Stat label="Published" value={String(challenges.filter(c => c.status === "PUBLISHED").length)} />
        <Stat label="Drafts" value={String(challenges.filter(c => c.status === "DRAFT").length)} />
      </Grid>
      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Challenges</Heading>
          {!loading && challenges.length === 0 ? <Empty title="No challenges" message="No challenges exist yet." /> : null}
          {challenges.length > 0 ? (
            <Table aria-label="All challenges">
              <Table.Header><Table.Row><Table.Head>Title</Table.Head><Table.Head>Status</Table.Head><Table.Head>ID</Table.Head></Table.Row></Table.Header>
              <Table.Body>
                {challenges.map((c) => (
                  <Table.Row key={c.id}>
                    <Table.Cell><Text type="body">{c.title ?? "—"}</Text></Table.Cell>
                    <Table.Cell><Badge label={c.status ?? "—"} variant={c.status === "PUBLISHED" ? "success" : "warning"} /></Table.Cell>
                    <Table.Cell><Text type="supporting" color="secondary">{c.id ?? "—"}</Text></Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          ) : null}
        </Stack>
      </Card>

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Users</Heading>
          {!loading && users.length === 0 ? <Empty title="No users loaded" message="User list depends on MS2 availability." /> : null}
          {users.length > 0 ? (
            <Table aria-label="Users">
              <Table.Header><Table.Row><Table.Head>Name</Table.Head><Table.Head>Email</Table.Head><Table.Head>ID</Table.Head></Table.Row></Table.Header>
              <Table.Body>
                {users.map((u: any, i) => (
                  <Table.Row key={u.id ?? i}>
                    <Table.Cell><Text type="body">{u.displayName ?? u.name ?? u.username ?? "—"}</Text></Table.Cell>
                    <Table.Cell><Text type="supporting" color="secondary">{u.email ?? "—"}</Text></Table.Cell>
                    <Table.Cell><Text type="supporting" color="secondary">{u.id ?? "—"}</Text></Table.Cell>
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
