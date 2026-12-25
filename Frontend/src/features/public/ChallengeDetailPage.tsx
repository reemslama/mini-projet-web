import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { challengesApi, type Challenge, type AcceptanceCriterion, type Prize } from "../../api-clients/ms1-challenges";
import { participantsApi } from "../../api-clients/ms2-participants";
import { useAuth } from "../../core/auth/auth";
import { Loading, ErrorState, formatDate, formatMoney } from "../../app/ui";

export function ChallengeDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, login, hasRole } = useAuth();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [criteria, setCriteria] = useState<AcceptanceCriterion[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<string>("overview");
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, cr, pr] = await Promise.all([
        challengesApi.get(id),
        challengesApi.criteria(id).catch(() => []),
        challengesApi.prizes(id).catch(() => []),
      ]);
      setChallenge(c);
      setCriteria(cr ?? []);
      setPrizes(pr ?? []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load challenge.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [id]);

  const apply = async () => {
    if (!user || !challenge?.id) return;
    setApplying(true);
    setApplyError(null);
    try {
      await participantsApi.apply(challenge.id, {
        challengeId: challenge.id,
        deposantId: user.id,
        type: "INDIVIDUAL",
      } as any);
      setApplied(true);
    } catch (e: any) {
      setApplyError(e?.message ?? "Could not register for this challenge.");
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <Loading label="Loading challenge…" />;
  if (error || !challenge) return <ErrorState message={error ?? "Challenge not found."} onRetry={() => void load()} />;

  return (
    <Stack gap={6}>
      <Stack gap={3}>
        <Stack gap={2} align="center" wrap="wrap">
          <Badge label={challenge.status ?? "UNKNOWN"} variant={challenge.status === "PUBLISHED" ? "success" : "neutral"} />
          {challenge.prizeAmount != null ? <Badge label={formatMoney(challenge.prizeAmount, challenge.currency ?? "EUR")} variant="info" /> : null}
        </Stack>
        <Heading level={1}>{challenge.title ?? "Challenge"}</Heading>
        <Text type="large" color="secondary">{challenge.description ?? ""}</Text>
        <Stack gap={2} align="center" wrap="wrap">
          {(challenge.tags ?? []).map((t) => <Badge key={t} label={t} variant="neutral" />)}
        </Stack>
        <Stack gap={4} align="center" wrap="wrap">
          <Text type="supporting" color="secondary">Deadline: {formatDate(challenge.deadline)}</Text>
          <Text type="supporting" color="secondary">Company: {challenge.companyId ?? "—"}</Text>
        </Stack>
        <Stack gap={2} align="center" wrap="wrap">
          {isAuthenticated && hasRole("DEVELOPER") ? (
            <Button label={applied ? "Registered" : "Register for this challenge"} variant="primary" isDisabled={applied || applying} isLoading={applying} onClick={() => void apply()} />
          ) : (
            <Button label="Sign in to register" variant="primary" onClick={() => void login(window.location.href)} />
          )}
          <Button label="Back to challenges" variant="ghost" onClick={() => navigate("/challenges")} />
        </Stack>
        {applyError ? <Text type="body" color="secondary">{applyError}</Text> : null}
        {applied ? <Badge label="Registration recorded" variant="success" /> : null}
      </Stack>

      <Divider />

      <Stack gap={4}>
        <TabList value={tab} onChange={(v) => setTab(String(v))} hasDivider>
          <Tab value="overview" label="Overview" />
          <Tab value="requirements" label="Requirements" />
          <Tab value="prizes" label="Prizes" />
        </TabList>

        {tab === "overview" ? (
          <Card padding={4}>
            <Stack gap={2}>
              <Heading level={4}>What you'll build</Heading>
              <Text type="body" color="secondary">{challenge.description ?? "No description provided."}</Text>
            </Stack>
          </Card>
        ) : null}

        {tab === "requirements" ? (
          <Stack gap={3}>
            {criteria.length === 0 ? <Text type="body" color="secondary">No acceptance criteria published yet.</Text> : null}
            {criteria.map((c, i) => (
              <Card key={c.id ?? i} padding={4}>
                <Stack gap={1}>
                  <Text type="label">{c.name ?? `Criterion ${i + 1}`}</Text>
                  <Text type="body" color="secondary">{c.description ?? ""}</Text>
                  {c.weight != null ? <Text type="supporting" color="secondary">Weight: {c.weight}</Text> : null}
                </Stack>
              </Card>
            ))}
          </Stack>
        ) : null}

        {tab === "prizes" ? (
          <Stack gap={3}>
            {prizes.length === 0 ? <Text type="body" color="secondary">No prizes published yet.</Text> : null}
            <Grid columns={{ minWidth: 200, max: 3 }} gap={4}>
              {prizes.map((p, i) => (
                <Card key={p.id ?? i} padding={4}>
                  <Stack gap={2}>
                    <Badge label={`#${p.rank ?? i + 1}`} variant={i === 0 ? "warning" : "neutral"} />
                    <Heading level={4}>{formatMoney(p.amount, p.currency ?? challenge.currency ?? "EUR")}</Heading>
                    <Text type="body" color="secondary">{p.description ?? "Prize"}</Text>
                  </Stack>
                </Card>
              ))}
            </Grid>
          </Stack>
        ) : null}
      </Stack>
    </Stack>
  );
}
