import { useEffect, useState } from "react";
import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useAuth } from "../../core/auth/auth";
import { participantsApi } from "../../api-clients/ms2-participants";
import { PageHeader, Loading, ErrorState, Empty } from "../../app/ui";

export function TeamsPage() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await participantsApi.userTeams(user.id);
      setTeams(Array.isArray(data) ? data : []);
    } catch (e: any) {
      // endpoint may not exist in all deployments
      setTeams([]);
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [user?.id]);

  const create = async () => {
    if (!name.trim() || !user?.id) return;
    setCreating(true);
    try {
      // MS2 has no explicit create-team endpoint in contract; keep local intent clear.
      // Fallback: store as a user-visible message; real endpoint can be wired when available.
      setError("Team creation endpoint is not exposed in the current MS2 contract. Teams are listed from your profile when available.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Stack gap={6}>
      <PageHeader title="Teams" subtitle="Collaborate with other builders on team challenges." />
      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Create a team</Heading>
          <TextInput label="Team name" value={name} onChange={setName} placeholder="My team" />
          <Button label="Create team" variant="primary" isLoading={creating} onClick={() => void create()} />
          {error ? <Text type="body" color="secondary">{error}</Text> : null}
        </Stack>
      </Card>
      {loading ? <Loading /> : null}
      {!loading && teams.length === 0 ? <Empty title="No teams yet" message="When team APIs are available, your teams will appear here." /> : null}
      {teams.map((t: any, i) => (
        <Card key={t.id ?? i} padding={4}>
          <Stack gap={1}>
            <Heading level={5}>{t.name ?? t.nom ?? "Team"}</Heading>
            <Text type="supporting" color="secondary">ID: {t.id ?? "—"}</Text>
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
