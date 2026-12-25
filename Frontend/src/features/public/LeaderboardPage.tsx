import { useState } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import type { TableColumn } from "@astryxdesign/core/Table";
import { reputationApi, type RankingEntry } from "../../api-clients/ms6-reputation";
import { useAsyncData } from "../../app/view-state";
import { DataTable, PageHeader, StateView } from "../../app/ui";

const PAGE_SIZE = 10;

const COLUMNS: TableColumn<RankingEntry>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (entry) => (
      <Text hasTabularNumbers>{entry.rank ?? "—"}</Text>
    ),
  },
  {
    key: "displayName",
    header: "Developer",
    renderCell: (entry) => entry.displayName ?? "—",
  },
  {
    key: "score",
    header: "Score",
    align: "end",
    renderCell: (entry) => (
      <Text hasTabularNumbers>{entry.score ?? "—"}</Text>
    ),
  },
];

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
      contentWidth={1000}
      header={
        <PageHeader
          title="Leaderboard"
          description="Developers ranked by reputation score from verified challenges."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            <VStack maxWidth={360}>
              <TextInput
                label="Filter by skill"
                placeholder="e.g. react, java"
                value={skill}
                onChange={(value) => {
                  setSkill(value);
                  setPage(0);
                }}
                startIcon="search"
              />
            </VStack>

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
                const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
                const currentPage = Math.min(page, totalPages - 1);
                const start = currentPage * PAGE_SIZE;
                const paged = rows.slice(start, start + PAGE_SIZE);

                return (
                  <VStack gap={4}>
                    <DataTable
                      data={paged}
                      columns={COLUMNS}
                      idKey={(entry) =>
                        entry.developerId ??
                        `${entry.rank ?? "r"}-${entry.displayName ?? "d"}`
                      }
                      emptyTitle="No ranked developers on this page"
                    />
                    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                      <Text type="supporting" color="secondary">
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
                          onClick={() =>
                            setPage(Math.min(totalPages - 1, currentPage + 1))
                          }
                        />
                      </HStack>
                    </HStack>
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
