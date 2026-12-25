import { useState } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Text, Heading } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { TrophyIcon } from "@heroicons/react/24/outline";
import type { TableColumn } from "@astryxdesign/core/Table";
import { reputationApi, type RankingEntry } from "../../api-clients/ms6-reputation";
import { useAsyncData } from "../../app/view-state";
import { DataTable, PageHeader, StateView } from "../../app/ui";

const PAGE_SIZE = 10;

function placementLabel(rank: number): string {
  if (rank === 1) return "1st place";
  if (rank === 2) return "2nd place";
  if (rank === 3) return "3rd place";
  return `Rank ${rank}`;
}

const COLUMNS: TableColumn<RankingEntry>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (entry) => <Text hasTabularNumbers>{entry.rank ?? "—"}</Text>,
  },
  {
    key: "displayName",
    header: "Developer",
    renderCell: (entry) => (
      <Text weight={entry.rank && entry.rank <= 3 ? "semibold" : "normal"}>
        {entry.displayName ?? "Unnamed developer"}
      </Text>
    ),
  },
  {
    key: "score",
    header: "Score",
    align: "end",
    renderCell: (entry) => <Text hasTabularNumbers>{entry.score ?? "—"}</Text>,
  },
];

function PodiumCard({ entry }: { entry: RankingEntry }) {
  const rank = entry.rank ?? 0;
  return (
    <Card padding={4} height="100%" elevation={rank === 1 ? "low" : "none"}>
      <VStack gap={3} height="100%">
        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
          <HStack gap={2} vAlign="center">
            <Icon icon={TrophyIcon} size="sm" color="secondary" />
            <Text type="supporting" color="secondary" weight="semibold">
              {placementLabel(rank)}
            </Text>
          </HStack>
          <Badge label={`Rank #${rank}`} variant="neutral" />
        </HStack>
        <VStack gap={1}>
          <Text type="body" weight="semibold" maxLines={2}>
            {entry.displayName ?? "Unnamed developer"}
          </Text>
          <Text type="supporting" color="secondary">
            Verified reputation score
          </Text>
        </VStack>
        <StackItem size="fill" />
        <Text size="2xl" weight="semibold" hasTabularNumbers>
          {entry.score ?? "—"}
        </Text>
      </VStack>
    </Card>
  );
}

export function LeaderboardPage() {
  const [skill, setSkill] = useState("");
  const [page, setPage] = useState(0);

  const state = useAsyncData(
    () => reputationApi.rankings({ skill: skill.trim() || undefined }),
    [skill],
  );

  return (
    <Layout
      height="fill"
      contentWidth={1120}
      header={
        <PageHeader
          title="Leaderboard"
          description="Developers ranked by reputation earned from verified challenge outcomes."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            <HStack gap={4} vAlign="end" hAlign="between" wrap="wrap">
              <VStack maxWidth={360} gap={1}>
                <TextInput
                  label="Filter by skill"
                  description="Shows developers ranked for the selected skill."
                  placeholder="e.g. react, java"
                  value={skill}
                  onChange={(value) => {
                    setSkill(value);
                    setPage(0);
                  }}
                  startIcon="search"
                />
              </VStack>
              <VStack gap={1} hAlign="end">
                <Text type="supporting" color="secondary">
                  Rankings update as verified results are recorded.
                </Text>
                {skill.trim() ? (
                  <HStack gap={1} vAlign="center" wrap="wrap">
                    <Text type="supporting" color="secondary" weight="semibold">
                      Active filter:
                    </Text>
                    <Badge label={`Skill: ${skill.trim()}`} variant="neutral" />
                  </HStack>
                ) : null}
              </VStack>
            </HStack>

            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No ranked developers yet"
              emptyDescription={
                skill.trim()
                  ? `No developers match “${skill.trim()}”. Try another skill.`
                  : "Rankings appear once challenges are judged and reputation events are recorded."
              }
              skeletonRows={6}
              render={(entries) => {
                const rows = Array.isArray(entries) ? entries : [];
                const podium = rows.filter((entry) => entry.rank === 1 || entry.rank === 2 || entry.rank === 3);
                const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
                const currentPage = Math.min(page, totalPages - 1);
                const start = currentPage * PAGE_SIZE;
                const paged = rows.slice(start, start + PAGE_SIZE);

                return (
                  <VStack gap={5}>
                    {podium.length > 0 && currentPage === 0 ? (
                      <VStack gap={3}>
                        <VStack gap={1}>
                          <Heading level={2}>Top developers</Heading>
                          <Text type="supporting" color="secondary">
                            {skill.trim()
                              ? "Top real ranked positions in the current skill filter."
                              : "Real rank 1–3 positions based on verified outcomes."}
                          </Text>
                        </VStack>
                        <Grid columns={{ minWidth: 220, max: 3 }} gap={4} align="stretch">
                          {podium.map((entry) => (
                            <PodiumCard
                              key={entry.developerId ?? `${entry.rank}-${entry.displayName ?? "developer"}`}
                              entry={entry}
                            />
                          ))}
                        </Grid>
                      </VStack>
                    ) : null}

                    <VStack gap={3}>
                      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                        <VStack gap={0}>
                          <Heading level={2}>All rankings</Heading>
                          <Text type="supporting" color="secondary" hasTabularNumbers>
                            {`${rows.length} developer${rows.length === 1 ? "" : "s"}${skill.trim() ? ` for “${skill.trim()}”` : ""}`}
                          </Text>
                        </VStack>
                      </HStack>
                      <DataTable
                        data={paged}
                        columns={COLUMNS}
                        idKey={(entry) =>
                          entry.developerId ?? `${entry.rank ?? "r"}-${entry.displayName ?? "d"}`
                        }
                        emptyTitle="No ranked developers on this page"
                      />
                      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                        <Text type="supporting" color="secondary" hasTabularNumbers>
                          {`Showing ${rows.length === 0 ? 0 : start + 1}–${Math.min(start + PAGE_SIZE, rows.length)} of ${rows.length}`}
                        </Text>
                        <HStack gap={2}>
                          <Button
                            label="Previous"
                            variant="secondary"
                            size="sm"
                            isDisabled={currentPage <= 0}
                            onClick={() => setPage(Math.max(0, currentPage - 1))}
                          />
                          <Button
                            label="Next"
                            variant="secondary"
                            size="sm"
                            isDisabled={currentPage >= totalPages - 1}
                            onClick={() => setPage(Math.min(totalPages - 1, currentPage + 1))}
                          />
                        </HStack>
                      </HStack>
                    </VStack>
                  </VStack>
                );
              }}
            />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
