import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Badge } from "@astryxdesign/core/Badge";
import { Table } from "@astryxdesign/core/Table";
import { participantsApi } from "../../api-clients/ms2-participants";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import { PageHeader, Loading, ErrorState, Empty, formatDate } from "../../app/ui";

export function MonitoringPage() {
  const [params] = useSearchParams();
  const [challengeId, setChallengeId] = useState(params.get("challengeId") ?? "");
  const [apps, setApps] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!challengeId.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const [a, s] = await Promise.all([
        participantsApi.listChallengeApplications(challengeId).catch(() => []),
        submissionsApi.list(challengeId).catch(() => []),
      ]);
      setApps(Array.isArray(a) ? a : []);
      setSubs(Array.isArray(s) ? s : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load monitoring data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (challengeId) void load(); }, []);

  const decide = async (appId: string, statut: "ACCEPTED" | "REJECTED") => {
    try {
      await participantsApi.updateApplication(appId, { statut } as any);
      await load();
    } catch (e: any) {
      setError(e?.message ?? "Decision failed.");
    }
  };

  return (
    <Stack gap={6}>
      <PageHeader title="Monitoring" subtitle="Track applications and submissions for a challenge." />
      <Card padding={4}>
        <Stack gap={3} align="end" wrap="wrap">
          <TextInput label="Challenge ID" value={challengeId} onChange={setChallengeId} placeholder="challenge id" />
          <Button label="Load" variant="secondary" onClick={() => void load()} />
        </Stack>
      </Card>
      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Applications</Heading>
          {!loading && apps.length === 0 ? <Empty title="No applications" message="Applications for this challenge will appear here." /> : null}
          {apps.length > 0 ? (
            <Table aria-label="Applications">
              <Table.Header><Table.Row><Table.Head>Applicant</Table.Head><Table.Head>Status</Table.Head><Table.Head>Date</Table.Head><Table.Head>Actions</Table.Head></Table.Row></Table.Header>
              <Table.Body>
                {apps.map((a: any, i) => (
                  <Table.Row key={a.id ?? i}>
                    <Table.Cell><Text type="body">{a.deposantId ?? a.equipeId ?? "—"}</Text></Table.Cell>
                    <Table.Cell><Badge label={a.statut ?? a.status ?? "PENDING"} variant="info" /></Table.Cell>
                    <Table.Cell><Text type="supporting" color="secondary">{formatDate(a.createdAt ?? a.dateCandidature)}</Text></Table.Cell>
                    <Table.Cell>
                      <Stack gap={1} align="center" wrap="wrap">
                        {a.id ? <Button label="Accept" variant="ghost" size="sm" onClick={() => void decide(a.id, "ACCEPTED")} /> : null}
                        {a.id ? <Button label="Reject" variant="ghost" size="sm" onClick={() => void decide(a.id, "REJECTED")} /> : null}
                      </Stack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          ) : null}
        </Stack>
      </Card>

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Submissions</Heading>
          {!loading && subs.length === 0 ? <Empty title="No submissions" message="Submissions for this challenge will appear here." /> : null}
          {subs.length > 0 ? (
            <Table aria-label="Submissions">
              <Table.Header><Table.Row><Table.Head>ID</Table.Head><Table.Head>Developer</Table.Head><Table.Head>Status</Table.Head><Table.Head>Submitted</Table.Head></Table.Row></Table.Header>
              <Table.Body>
                {subs.map((s: any, i) => (
                  <Table.Row key={s.id ?? i}>
                    <Table.Cell><Text type="body">{s.id ?? "—"}</Text></Table.Cell>
                    <Table.Cell><Text type="body">{s.developerId ?? "—"}</Text></Table.Cell>
                    <Table.Cell><Badge label={s.status ?? "—"} variant="info" /></Table.Cell>
                    <Table.Cell><Text type="supporting" color="secondary">{formatDate(s.submittedAt ?? s.createdAt)}</Text></Table.Cell>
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
