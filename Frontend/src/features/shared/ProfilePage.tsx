import { useEffect, useState } from "react";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useAuth } from "../../core/auth/auth";
import { participantsApi, type Utilisateur } from "../../api-clients/ms2-participants";
import { PageHeader, Loading, ErrorState } from "../../app/ui";

export function ProfilePage() {
  const { user, roles } = useAuth();
  const [profile, setProfile] = useState<Utilisateur | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [github, setGithub] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const p = await participantsApi.getUser(user.id);
      setProfile(p);
      setDisplayName((p as any).displayName ?? (p as any).name ?? user.name ?? "");
      setBio((p as any).bio ?? "");
      setGithub((p as any).githubUrl ?? (p as any).github ?? "");
    } catch (e: any) {
      // profile may not exist yet; allow creation
      setDisplayName(user.name ?? "");
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [user?.id]);

  const save = async () => {
    if (!user?.id) return;
    setSaving(true);
    setSaved(false);
    try {
      const body: any = { keycloakId: user.id, displayName, bio, githubUrl: github, email: user.email };
      const savedProfile = profile
        ? await participantsApi.updateUser(user.id, body)
        : await participantsApi.createUser(body);
      setProfile(savedProfile);
      setSaved(true);
    } catch (e: any) {
      setError(e?.message ?? "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack gap={6}>
      <PageHeader title="Profile" subtitle="Your account and public builder profile." />
      {loading ? <Loading /> : null}
      <Grid columns={{ minWidth: 280, max: 2 }} gap={4}>
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={4}>Account</Heading>
            <Text type="body">Name: {user?.name ?? "—"}</Text>
            <Text type="body">Username: {user?.username ?? "—"}</Text>
            <Text type="body">Email: {user?.email ?? "—"}</Text>
            <Stack gap={2} align="center" wrap="wrap">
              {roles.map((r) => <Badge key={r} label={r} variant="info" />)}
            </Stack>
          </Stack>
        </Card>
        <Card padding={5}>
          <Stack gap={3}>
            <Heading level={4}>Builder profile</Heading>
            <TextInput label="Display name" value={displayName} onChange={setDisplayName} />
            <TextInput label="Bio" value={bio} onChange={setBio} placeholder="What do you build?" />
            <TextInput label="GitHub URL" value={github} onChange={setGithub} placeholder="https://github.com/you" />
            {error ? <Text type="body" color="secondary">{error}</Text> : null}
            {saved ? <Badge label="Saved" variant="success" /> : null}
            <Button label={saving ? "Saving…" : "Save profile"} variant="primary" isLoading={saving} onClick={() => void save()} />
          </Stack>
        </Card>
      </Grid>
    </Stack>
  );
}
