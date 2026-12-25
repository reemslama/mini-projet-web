import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Table } from "@astryxdesign/core/Table";
import { reputationApi, type RankingEntry } from "../../api-clients/ms6-reputation";
import { PageHeader, Loading, ErrorState, Empty } from "../../app/ui";

export function LeaderboardPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<RankingEntry[]>([]);
  const [skill, setSkill] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await reputationApi.rankings({ skill: skill || undefined, size: 50 });
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load rankings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  return (
    <Stack gap={6}>
      <PageHeader title="Leaderboard" subtitle="Top builders ranked by verified reputation." />
      <Stack gap={2} align="end" wrap="wrap">
        <TextInput label="Filter by skill" value={skill} onChange={setSkill} placeholder="e.g. java" />
        <Button label="Filter" variant="secondary" onClick={() => void load()} />
      </Stack>
      {loading ? <Loading label="Loading rankings…" /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && rows.length === 0 ? <Empty title="No rankings yet" message="Rankings appear after challenges are scored." /> : null}
      {!loading && !error && rows.length > 0 ? (
        <Table aria-label="Leaderboard">
          <Table.Header>
            <Table.Row>
              <Table.Head>Rank</Table.Head>
              <Table.Head>Developer</Table.Head>
              <Table.Head>Score</Table.Head>
              <Table.Head>Action</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map((r: any, i) => (
              <Table.Row key={r.developerId ?? i}>
                <Table.Cell><Text type="body">{String(r.rank ?? i + 1)}</Text></Table.Cell>
                <Table.Cell><Text type="body">{r.developerName ?? r.developerId ?? "—"}</Text></Table.Cell>
                <Table.Cell><Text type="body">{String(r.score ?? r.totalScore ?? "—")}</Text></Table.Cell>
                <Table.Cell>
                  {r.developerId ? <Button label="View reputation" variant="ghost" size="sm" onClick={() => navigate(`/reputation/${r.developerId}`)} /> : <Text type="supporting" color="secondary">—</Text>}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      ) : null}
    </Stack>
  );
}
