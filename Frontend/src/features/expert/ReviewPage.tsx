import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Badge } from "@astryxdesign/core/Badge";
import { evaluationApi } from "../../api-clients/ms4-evaluation";
import { PageHeader, Loading, ErrorState } from "../../app/ui";

export function ReviewPage() {
  const { id = "" } = useParams();
  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState("80");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await evaluationApi.evaluationDetails(id).catch(() => null);
      setDetails(d);
      if (!d) {
        const e = await evaluationApi.getEvaluation(id).catch(() => null);
        setDetails(e ? { evaluation: e } : null);
      }
    } catch (e: any) {
      setError(e?.message ?? "Failed to load evaluation.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [id]);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const evaluation = details?.evaluation ?? details;
      await evaluationApi.updateEvaluation(id, {
        ...evaluation,
        score: Number(score),
        comment,
        status: "COMPLETED",
      } as any);
      setSaved(true);
    } catch (e: any) {
      setError(e?.message ?? "Could not save review.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading review…" />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const evaluation = details?.evaluation ?? details ?? {};
  return (
    <Stack gap={6}>
      <PageHeader title="Review submission" subtitle={`Evaluation ${id}`} />
      <Card padding={5}>
        <Stack gap={2}>
          <Heading level={4}>Context</Heading>
          <Text type="body">Challenge: {evaluation.challengeId ?? details?.challenge?.id ?? "—"}</Text>
          <Text type="body">Submission: {evaluation.submissionId ?? details?.submission?.id ?? "—"}</Text>
          <Badge label={evaluation.status ?? "PENDING"} variant="info" />
        </Stack>
      </Card>
      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Score</Heading>
          <TextInput label="Score (0-100)" value={score} onChange={setScore} />
          <TextInput label="Comment" value={comment} onChange={setComment} placeholder="Feedback for the builder" />
          {saved ? <Badge label="Saved" variant="success" /> : null}
          <Button label="Save review" variant="primary" isLoading={saving} onClick={() => void save()} />
        </Stack>
      </Card>
    </Stack>
  );
}
