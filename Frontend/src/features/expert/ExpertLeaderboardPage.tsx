import { useState } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Card } from "@astryxdesign/core/Card";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Divider } from "@astryxdesign/core/Divider";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  PageHeader,
  SectionHeading,
  StateView,
  DataTable,
  formatCurrency,
} from "../../app/ui";
import { useAsyncData } from "../../app/view-state";
import { challengesApi } from "../../api-clients/ms1-challenges";
import {
  evaluationApi,
  type Expert,
  type LeaderboardEntry,
  type Winner,
} from "../../api-clients/ms4-evaluation";
import { reputationApi, type RankingEntry } from "../../api-clients/ms6-reputation";

type ChallengeData = {
  experts: Expert[];
  leaderboard: LeaderboardEntry[];
  winners: Winner[];
};

const EXPERT_COLUMNS: TableColumn<Expert>[] = [
  {
    key: "displayName",
    header: "Expert",
    renderCell: (expert) => <Text>{expert.displayName}</Text>,
  },
  {
    key: "domains",
    header: "Domains",
    renderCell: (expert) => (
      <Text>
        {expert.domains && expert.domains.length > 0
          ? expert.domains.join(", ")
          : "—"}
      </Text>
    ),
  },
  {
    key: "keycloakId",
    header: "Keycloak ID",
    renderCell: (expert) => <Text type="code">{expert.keycloakId}</Text>,
  },
  {
    key: "id",
    header: "Expert ID",
    renderCell: (expert) => <Text type="code">{expert.id ?? "—"}</Text>,
  },
];

const SCORE_COLUMNS: TableColumn<LeaderboardEntry>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (entry) => <Text hasTabularNumbers>{entry.rank ?? "—"}</Text>,
  },
  {
    key: "submissionId",
    header: "Submission",
    renderCell: (entry) => <Text type="code">{entry.submissionId ?? "—"}</Text>,
  },
  {
    key: "applicantId",
    header: "Applicant",
    renderCell: (entry) => <Text type="code">{entry.applicantId ?? "—"}</Text>,
  },
  {
    key: "averageScore",
    header: "Average score",
    align: "end",
    renderCell: (entry) => (
      <Text hasTabularNumbers>
        {entry.averageScore !== undefined ? entry.averageScore.toFixed(2) : "—"}
      </Text>
    ),
  },
  {
    key: "evaluationsCount",
    header: "Evaluations",
    align: "end",
    renderCell: (entry) => (
      <Text hasTabularNumbers>{entry.evaluationsCount ?? "—"}</Text>
    ),
  },
];

const WINNER_COLUMNS: TableColumn<Winner>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (winner) => <Text hasTabularNumbers>{winner.rank ?? "—"}</Text>,
  },
  {
    key: "submissionId",
    header: "Submission",
    renderCell: (winner) => <Text type="code">{winner.submissionId ?? "—"}</Text>,
  },
  {
    key: "applicantId",
    header: "Applicant",
    renderCell: (winner) => <Text type="code">{winner.applicantId ?? "—"}</Text>,
  },
  {
    key: "score",
    header: "Score",
    align: "end",
    renderCell: (winner) => (
      <Text hasTabularNumbers>
        {winner.score !== undefined ? winner.score.toFixed(2) : "—"}
      </Text>
    ),
  },
  {
    key: "prizeAmount",
    header: "Prize",
    align: "end",
    renderCell: (winner) => (
      <Text hasTabularNumbers>
        {winner.prizeAmount !== undefined ? formatCurrency(winner.prizeAmount) : "—"}
      </Text>
    ),
  },
];

const RANKING_COLUMNS: TableColumn<RankingEntry>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (entry) => <Text hasTabularNumbers>{entry.rank ?? "—"}</Text>,
  },
  {
    key: "displayName",
    header: "Developer",
    renderCell: (entry) => (
      <Text>{entry.displayName ?? entry.developerId ?? "Unknown developer"}</Text>
    ),
  },
  {
    key: "developerId",
    header: "Developer ID",
    renderCell: (entry) => <Text type="code">{entry.developerId ?? "—"}</Text>,
  },
  {
    key: "score",
    header: "Reputation score",
    align: "end",
    renderCell: (entry) => (
      <Text hasTabularNumbers>{entry.score ?? "—"}</Text>
    ),
  },
];

export function ExpertLeaderboardPage() {
  const [tab, setTab] = useState("evaluators");
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);
  const [skill, setSkill] = useState("");

  const challengesState = useAsyncData(
    (_signal) => challengesApi.list({ size: 50 }),
    [],
  );
  const challengeList =
    challengesState.status === "ready" ? challengesState.data.content : [];
  const firstChallengeId = challengeList.find((challenge) => challenge.id)?.id ?? null;
  const challengeId = selectedChallengeId ?? firstChallengeId;

  const dataState = useAsyncData<ChallengeData>(async (_signal) => {
    if (!challengeId) {
      const experts = await evaluationApi.listExperts().catch(() => [] as Expert[]);
      return { experts, leaderboard: [], winners: [] };
    }
    const [experts, leaderboard, winners] = await Promise.all([
      evaluationApi.listExperts(),
      evaluationApi.leaderboard(challengeId),
      evaluationApi.getWinners(challengeId).catch(() => [] as Winner[]),
    ]);
    return { experts, leaderboard, winners };
  }, [challengeId]);

  const trimmedSkill = skill.trim();
  const rankingsState = useAsyncData<RankingEntry[]>(
    (_signal) => reputationApi.rankings({ skill: trimmedSkill || undefined }),
    [trimmedSkill],
  );

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      header={
        <PageHeader
          title="Expert leaderboard"
          description="Evaluators, challenge scores and declared winners."
          actions={
            <HStack gap={3} vAlign="center" wrap="wrap">
              <StateView
                state={challengesState}
                onRetry={challengesState.reload}
                emptyTitle="No challenges available"
                emptyDescription="No challenges were returned by the challenge service."
                skeletonRows={1}
                render={(page) => {
                  const options = page.content
                    .filter((challenge) => challenge.id)
                    .map((challenge) => ({
                      value: challenge.id as string,
                      label: challenge.title,
                    }));
                  return (
                    <Selector
                      label="Challenge"
                      options={options}
                      value={challengeId ?? undefined}
                      onChange={setSelectedChallengeId}
                      placeholder="Select a challenge"
                      size="sm"
                      width={320}
                    />
                  );
                }}
              />
            </HStack>
          }
        />
      }
      content={
        <LayoutContent role="main" padding={4}>
          <VStack gap={4}>
            <TabList value={tab} onChange={setTab} hasDivider>
              <Tab label="Evaluators" value="evaluators" />
              <Tab label="Scores" value="scores" />
              <Tab label="Winners" value="winners" />
            </TabList>

            {tab === "evaluators" ? (
              <VStack gap={3}>
                <SectionHeading
                  title="Evaluators"
                  description="Registered MS4 expert profiles."
                />
                <StateView
                  state={dataState}
                  onRetry={dataState.reload}
                  skeletonRows={5}
                  render={(data) =>
                    data.experts.length === 0 ? (
                      <EmptyState
                        title="No evaluators"
                        description="No expert profiles are registered in the evaluation service."
                        isCompact
                      />
                    ) : (
                      <Card padding={0}>
                        <DataTable<Expert>
                          data={data.experts}
                          columns={EXPERT_COLUMNS}
                          idKey={(expert) => expert.id ?? expert.keycloakId}
                          emptyTitle="No evaluators"
                        />
                      </Card>
                    )
                  }
                />
              </VStack>
            ) : null}

            {tab === "scores" ? (
              <VStack gap={6}>
                <VStack gap={3}>
                  <SectionHeading
                    title="Challenge scores"
                    description="Weighted average scores from expert evaluations."
                  />
                  <StateView
                    state={dataState}
                    onRetry={dataState.reload}
                    skeletonRows={5}
                    render={(data) =>
                      data.leaderboard.length === 0 ? (
                        <EmptyState
                          title="No scores yet"
                          description={
                            challengeId
                              ? "No evaluations have produced leaderboard scores for this challenge yet."
                              : "Select a challenge to see its scores."
                          }
                          isCompact
                        />
                      ) : (
                        <Card padding={0}>
                          <DataTable<LeaderboardEntry>
                            data={data.leaderboard}
                            columns={SCORE_COLUMNS}
                            idKey={(entry) =>
                              entry.submissionId ??
                              `${entry.rank ?? 0}-${entry.applicantId ?? "row"}`
                            }
                            emptyTitle="No scores yet"
                          />
                        </Card>
                      )
                    }
                  />
                </VStack>

                <Divider />

                <VStack gap={3}>
                  <HStack gap={4} vAlign="center" wrap="wrap">
                    <SectionHeading
                      title="Reputation rankings"
                      description="Developer reputation scores, optionally filtered by skill."
                    />
                    <TextInput
                      label="Skill filter"
                      value={skill}
                      onChange={setSkill}
                      placeholder="e.g. React, Python"
                      isOptional
                      hasClear
                      width={260}
                    />
                  </HStack>
                  <StateView
                    state={rankingsState}
                    onRetry={rankingsState.reload}
                    emptyTitle="No rankings available"
                    emptyDescription={
                      trimmedSkill
                        ? `No developers are ranked for the skill "${trimmedSkill}".`
                        : "No developer rankings were returned."
                    }
                    skeletonRows={5}
                    render={(rankings) => (
                      <Card padding={0}>
                        <DataTable<RankingEntry>
                          data={rankings}
                          columns={RANKING_COLUMNS}
                          idKey={(entry) =>
                            entry.developerId ??
                            `${entry.rank ?? 0}-${entry.displayName ?? "row"}`
                          }
                          emptyTitle="No rankings available"
                        />
                      </Card>
                    )}
                  />
                </VStack>
              </VStack>
            ) : null}

            {tab === "winners" ? (
              <VStack gap={3}>
                <SectionHeading
                  title="Winners"
                  description="Winners declared for the selected challenge."
                />
                <StateView
                  state={dataState}
                  onRetry={dataState.reload}
                  skeletonRows={5}
                  render={(data) =>
                    data.winners.length === 0 ? (
                      <EmptyState
                        title="No winners declared"
                        description={
                          challengeId
                            ? "No winners have been declared for this challenge yet."
                            : "Select a challenge to see its winners."
                        }
                        isCompact
                      />
                    ) : (
                      <Card padding={0}>
                        <DataTable<Winner>
                          data={data.winners}
                          columns={WINNER_COLUMNS}
                          idKey={(winner) =>
                            winner.id ??
                            winner.submissionId ??
                            `${winner.rank ?? 0}-${winner.applicantId ?? "row"}`
                          }
                          emptyTitle="No winners declared"
                        />
                      </Card>
                    )
                  }
                />
              </VStack>
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
