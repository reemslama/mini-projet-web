import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import { verificationApi } from "../../api-clients/ms5-verification";
import { PageHeader, Loading, ErrorState, formatDate } from "../../app/ui";

export function SubmissionDetailPage() {
  const { id = "" } = useParams();
  const [sub, setSub] = useState<any>(null);
  const [verdict, setVerdict] = useState<any>(null);
  const [logs, setLogs] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const s = await submissionsApi.get(id);
      setSub(s);
      const v = await submissionsApi.getVerdict(id).catch(() => null);
      setVerdict(v);
      const verId = (v as any)?.verificationId;
      if (verId) {
        const l = await verificationApi.logs(verId).catch(() => "");
        setLogs(typeof l === "string" ? l : "");
      }
    } catch (e: any) {
      setError(e?.message ?? "Failed to load submission.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [id]);

  if (loading) return <Loading label="Loading submission…" />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <Stack gap={6}>
      <PageHeader title="Submission" subtitle={`Submission ${id}`} action={{ label: "Refresh", onClick: () => void load(), variant: "secondary" }} />
      <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
        <Card padding={4}><Stack gap={1}><Text type="label" color="secondary">Status</Text><Badge label={sub?.status ?? "—"} variant="info" /></Stack></Card>
        <Card padding={4}><Stack gap={1}><Text type="label" color="secondary">Challenge</Text><Text type="body">{sub?.challengeId ?? "—"}</Text></Stack></Card>
        <Card padding={4}><Stack gap={1}><Text type="label" color="secondary">Submitted</Text><Text type="body">{formatDate(sub?.submittedAt ?? sub?.createdAt)}</Text></Stack></Card>
      </Grid>

      <Card padding={5}>
        <Stack gap={2}>
          <Heading level={4}>Repository</Heading>
          <Text type="body">Repo: {sub?.repoUrl ?? "—"}</Text>
          <Text type="body">Branch: {sub?.branch ?? "—"}</Text>
          <Text type="body">Commit: {sub?.commitSha ?? "—"}</Text>
        </Stack>
      </Card>

      <Card padding={5}>
        <Stack gap={2}>
          <Heading level={4}>Verdict</Heading>
          {verdict ? (
            <>
              <Badge label={(verdict as any).result ?? (verdict as any).status ?? "PENDING"} variant={(verdict as any).result === "PASS" ? "success" : "warning"} />
              <Text type="body" color="secondary">{(verdict as any).message ?? (verdict as any).summary ?? "No message."}</Text>
            </>
          ) : <Text type="body" color="secondary">No verdict yet.</Text>}
        </Stack>
      </Card>

      <Card padding={5}>
        <Stack gap={2}>
          <Heading level={4}>Verification logs</Heading>
          <Text type="code" color="secondary">{logs || "No logs available."}</Text>
        </Stack>
      </Card>
    </Stack>
  );
}
