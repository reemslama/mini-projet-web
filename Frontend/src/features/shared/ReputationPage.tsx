import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { reputationApi, type ReputationProfile, type Badge as RepBadge } from "../../api-clients/ms6-reputation";
import { PageHeader, Loading, ErrorState, Empty, Stat } from "../../app/ui";

export function ReputationPage() {
  const { id = "" } = useParams();
  const [profile, setProfile] = useState<ReputationProfile | null>(null);
  const [badges, setBadges] = useState<RepBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, b] = await Promise.all([
        reputationApi.profile(id),
        reputationApi.badges(id).catch(() => []),
      ]);
      setProfile(p);
      setBadges(Array.isArray(b) ? b : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load reputation.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [id]);

  if (loading) return <Loading label="Loading reputation…" />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const p: any = profile ?? {};
  return (
    <Stack gap={6}>
      <PageHeader title={p.developerName ?? "Reputation"} subtitle={`Developer ${id}`} />
      <Grid columns={{ minWidth: 200, max: 4 }} gap={4}>
        <Stat label="Total score" value={String(p.totalScore ?? p.score ?? "—")} />
        <Stat label="Rank" value={String(p.rank ?? "—")} />
        <Stat label="Challenges won" value={String(p.wins ?? p.challengesWon ?? "—")} />
        <Stat label="Badges" value={String(badges.length)} />
      </Grid>

      <Card padding={5}>
        <Stack gap={3}>
          <Heading level={4}>Badges</Heading>
          {badges.length === 0 ? <Empty title="No badges yet" message="Badges appear when challenges are completed and verified." /> : (
            <Stack gap={2} align="center" wrap="wrap">
              {badges.map((b: any, i) => <Badge key={b.id ?? i} label={b.name ?? b.label ?? "Badge"} variant="success" />)}
            </Stack>
          )}
        </Stack>
      </Card>

      <Card padding={5}>
        <Stack gap={2}>
          <Heading level={4}>Skills</Heading>
          <Stack gap={2} align="center" wrap="wrap">
            {(p.skills ?? []).length ? (p.skills ?? []).map((s: string) => <Badge key={s} label={s} variant="neutral" />) : <Text type="body" color="secondary">No skills recorded yet.</Text>}
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
