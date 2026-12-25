import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { challengesApi, type Challenge, type ChallengeStatus } from "../../api-clients/ms1-challenges";
import { PageHeader, Empty, Loading, ErrorState, formatDate, formatMoney } from "../../app/ui";

const statuses: Array<{ label: string; value: "" | ChallengeStatus }> = [
  { label: "All statuses", value: "" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Draft", value: "DRAFT" },
  { label: "Closed", value: "CLOSED" },
];

function statusVariant(status?: string) {
  if (status === "PUBLISHED") return "success" as const;
  if (status === "CLOSED") return "neutral" as const;
  if (status === "DRAFT") return "warning" as const;
  return "info" as const;
}

export function ChallengesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tag, setTag] = useState("");
  const [status, setStatus] = useState<"" | ChallengeStatus>("");
  const [minPrize, setMinPrize] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const load = async (p = page) => {
    setLoading(true);
    setError(null);
    try {
      const res = await challengesApi.list({
        tag: tag || undefined,
        status: status || undefined,
        minPrize: minPrize ? Number(minPrize) : undefined,
        page: p,
        size: 12,
      });
      setItems(res.content);
      setTotalPages(res.totalPages);
      setPage(res.number);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load challenges.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(0); }, []);

  return (
    <Stack gap={6}>
      <PageHeader title="Challenges" subtitle="Browse active challenges and find one worth shipping for." />

      <Card padding={4}>
        <Stack gap={3}>
          <Grid columns={{ minWidth: 220, max: 4 }} gap={3}>
            <TextInput label="Tag" value={tag} onChange={(v) => setTag(v)} placeholder="e.g. ai" />
            <TextInput label="Min prize (EUR)" value={minPrize} onChange={(v) => setMinPrize(v)} placeholder="1000" type="text" />
            <Stack gap={1}>
              <Text type="label">Status</Text>
              <Stack gap={1} align="center" wrap="wrap">
                {statuses.map((s) => (
                  <Button key={s.label} label={s.label} size="sm" variant={status === s.value ? "primary" : "ghost"} onClick={() => setStatus(s.value)} />
                ))}
              </Stack>
            </Stack>
            <Stack gap={1} justify="end">
              <Button label="Apply filters" variant="secondary" onClick={() => void load(0)} />
            </Stack>
          </Grid>
        </Stack>
      </Card>

      {loading ? <Loading label="Loading challenges…" /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load(page)} /> : null}
      {!loading && !error && items.length === 0 ? (
        <Empty title="No challenges found" message="Try different filters or check back later." actionLabel="Clear filters" onAction={() => { setTag(""); setStatus(""); setMinPrize(""); void challengesApi.list({ page: 0, size: 12 }).then(r => { setItems(r.content); setTotalPages(r.totalPages); setPage(r.number); }).catch(() => {}); }} />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <Grid columns={{ minWidth: 280, max: 3 }} gap={4}>
          {items.map((c) => (
            <Card key={c.id} padding={4}>
              <Stack gap={3}>
                <Stack gap={2} align="center" justify="between" wrap="wrap">
                  <Badge label={c.status ?? "UNKNOWN"} variant={statusVariant(c.status)} />
                  {c.prizeAmount != null ? <Text type="label" color="secondary">{formatMoney(c.prizeAmount, c.currency ?? "EUR")}</Text> : null}
                </Stack>
                <Heading level={4}>{c.title ?? "Untitled challenge"}</Heading>
                <Text type="body" color="secondary" maxLines={3}>{c.description ?? "No description provided."}</Text>
                <Stack gap={2} align="center" wrap="wrap">
                  {(c.tags ?? []).slice(0, 3).map((t) => <Badge key={t} label={t} variant="neutral" />)}
                </Stack>
                <Stack gap={2} align="center" justify="between" wrap="wrap">
                  <Text type="supporting" color="secondary">Deadline {formatDate(c.deadline)}</Text>
                  <Button label="View" variant="secondary" size="sm" onClick={() => navigate(`/challenges/${c.id}`)} />
                </Stack>
              </Stack>
            </Card>
          ))}
        </Grid>
      ) : null}

      {totalPages > 1 ? (
        <Stack gap={2} align="center" justify="center">
          <Button label="Previous" variant="ghost" size="sm" isDisabled={page <= 0} onClick={() => void load(page - 1)} />
          <Text type="supporting" color="secondary">Page {page + 1} of {totalPages}</Text>
          <Button label="Next" variant="ghost" size="sm" isDisabled={page >= totalPages - 1} onClick={() => void load(page + 1)} />
        </Stack>
      ) : null}
    </Stack>
  );
}
