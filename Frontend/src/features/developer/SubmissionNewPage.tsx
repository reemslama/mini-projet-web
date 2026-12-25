import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Badge } from "@astryxdesign/core/Badge";
import { useAuth } from "../../core/auth/auth";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import { PageHeader } from "../../app/ui";

export function SubmissionNewPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [challengeId, setChallengeId] = useState(params.get("challengeId") ?? "");
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [commitSha, setCommitSha] = useState("");
  const [ack, setAck] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = challengeId.trim() && repoUrl.trim().startsWith("http") && branch.trim() && ack;

  const submit = async () => {
    if (!user?.id || !valid) return;
    setSaving(true);
    setError(null);
    try {
      const created: any = await submissionsApi.create({
        challengeId,
        developerId: user.id,
        repoUrl,
        branch,
        commitSha: commitSha || undefined,
      } as any);
      // submit (freeze)
      const submitted = created?.id
        ? await submissionsApi.submit(created.id, { commitSha: commitSha || undefined })
        : created;
      const id = (submitted as any)?.id ?? created?.id;
      if (id) navigate(`/dev/submissions/${id}`);
      else navigate("/dev");
    } catch (e: any) {
      setError(e?.message ?? "Could not create submission.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack gap={6}>
      <PageHeader title="New submission" subtitle="Submit a frozen Git commit for a challenge." />
      <Card padding={5}>
        <Stack gap={4}>
          <TextInput label="Challenge ID" value={challengeId} onChange={setChallengeId} placeholder="challenge id" isRequired />
          <TextInput label="GitHub repository URL" value={repoUrl} onChange={setRepoUrl} placeholder="https://github.com/org/repo" type="url" isRequired />
          <TextInput label="Branch" value={branch} onChange={setBranch} placeholder="main" />
          <TextInput label="Commit SHA (optional, will be frozen)" value={commitSha} onChange={setCommitSha} placeholder="abc1234" />
          <Stack gap={2}>
            <Text type="label">Confirmation</Text>
            <Stack gap={2} align="center">
              <Button label={ack ? "Acknowledged" : "I understand the commit is frozen"} variant={ack ? "secondary" : "ghost"} onClick={() => setAck(!ack)} />
              {ack ? <Badge label="Ready" variant="success" /> : <Badge label="Required" variant="warning" /> }
            </Stack>
          </Stack>
          {error ? <Text type="body" color="secondary">{error}</Text> : null}
          <Stack gap={2} align="center" wrap="wrap">
            <Button label="Submit" variant="primary" isDisabled={!valid || saving} isLoading={saving} onClick={() => void submit()} />
            <Button label="Cancel" variant="ghost" onClick={() => navigate("/dev")} />
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
