import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Badge } from "@astryxdesign/core/Badge";
import { Table } from "@astryxdesign/core/Table";
import { evaluationApi } from "../../api-clients/ms4-evaluation";
import { PageHeader, Loading, ErrorState, Empty } from "../../app/ui";

export function ExpertQueuePage() {
  const navigate = useNavigate();
  const [challengeId, setChallengeId] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // No direct "queue" endpoint in contract; use evaluations list and leaderboard context.
      const data = await evaluationApi.listEvaluations().catch(() => []);
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const filtered = rows.filter((r: any) => !challengeId || r.challengeId === challengeId);

  return (
    <Stack gap={6}>
      <PageHeader title="Evaluation queue" subtitle="Review submissions and submit scores." action={{ label: "Refresh", onClick: () => void load(), variant: "secondary" }} />
      <Stack gap={2} align="end" wrap="wrap">
        <TextInput label="Filter by challenge ID" value={challengeId} onChange={setChallengeId} placeholder="challenge id" />
        <Button label="Apply" variant="secondary" onClick={() => void load()} />
      </Stack>
      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && filtered.length === 0 ? <Empty title="No evaluations found" message="Evaluations will appear here when available." /> : null}
      {!loading && !error && filtered.length > 0 ? (
        <Table aria-label="Evaluation queue">
          <Table.Header><Table.Row><Table.Head>ID</Table.Head><Table.Head>Challenge</Table.Head><Table.Head>Submission</Table.Head><Table.Head>Status</Table.Head><Table.Head>Action</Table.Head></Table.Row></Table.Header>
          <Table.Body>
            {filtered.map((r: any, i) => (
              <Table.Row key={r.id ?? i}>
                <Table.Cell><Text type="body">{r.id ?? "—"}</Text></Table.Cell>
                <Table.Cell><Text type="body">{r.challengeId ?? "—"}</Text></Table.Cell>
                <Table.Cell><Text type="body">{r.submissionId ?? "—"}</Text></Table.Cell>
                <Table.Cell><Badge label={r.status ?? "PENDING"} variant="info" /></Table.Cell>
                <Table.Cell><Button label="Review" variant="ghost" size="sm" onClick={() => navigate(`/expert/review/${r.id ?? r.submissionId ?? ""}`)} /></Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      ) : null}
    </Stack>
  );
}
