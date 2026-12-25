import { useState } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  PageHeader,
  StateView,
  DataTable,
  StatusBadge,
  formatDateTime,
} from "../../app/ui";
import { useAsyncData } from "../../app/view-state";
import { useAuth } from "../../core/auth/auth";
import { challengesApi, type Challenge } from "../../api-clients/ms1-challenges";
import {
  submissionsApi,
  type Submission,
  type Verdict,
} from "../../api-clients/ms3-submissions";
import { evaluationApi, type Evaluation, type Expert } from "../../api-clients/ms4-evaluation";
import {
  verificationApi,
  type SimilarityReport,
} from "../../api-clients/ms5-verification";

type QueueRow = {
  id: string;
  submission: Submission;
  challenge: Challenge;
  verdict: Verdict | null;
  similarity: SimilarityReport | null;
  myEvaluation: Evaluation | null;
};

const STATUS_OPTIONS = [
  "DRAFT",
  "SUBMITTED",
  "VERIFYING",
  "PASSED",
  "REJECTED",
  "WITHDRAWN",
].map((status) => ({ value: status, label: status }));

function similarityPercent(value?: number): string {
  if (typeof value !== "number") return "—";
  return `${Math.round(value * 100)}%`;
}

function filterRows(
  rows: QueueRow[],
  queueFilter: string,
  statusFilter: string | null,
): QueueRow[] {
  return rows.filter((row) => {
    if (queueFilter === "flagged" && row.similarity?.flagged !== true) return false;
    if (queueFilter === "mine" && !row.myEvaluation) return false;
    if (statusFilter && row.submission.status !== statusFilter) return false;
    return true;
  });
}

const COLUMNS: TableColumn<QueueRow>[] = [
  {
    key: "repo",
    header: "Repository",
    renderCell: (row) => (
      <VStack gap={0.5}>
        <Link href={row.submission.repoUrl} isExternalLink>
          {row.submission.repoUrl}
        </Link>
        <Text type="supporting" color="secondary">
          {row.submission.branch}
        </Text>
      </VStack>
    ),
  },
  {
    key: "challenge",
    header: "Challenge",
    renderCell: (row) => <Text>{row.challenge.title}</Text>,
  },
  {
    key: "status",
    header: "Status",
    renderCell: (row) => <StatusBadge status={row.submission.status} />,
  },
  {
    key: "verdict",
    header: "Verdict",
    renderCell: (row) =>
      row.verdict?.result ? (
        <StatusBadge status={row.verdict.result} />
      ) : (
        <Text color="secondary">—</Text>
      ),
  },
  {
    key: "similarity",
    header: "Similarity",
    align: "end",
    renderCell: (row) => {
      if (!row.similarity) return <Text color="secondary">—</Text>;
      return (
        <HStack gap={2} vAlign="center">
          <Text hasTabularNumbers>{similarityPercent(row.similarity.maxSimilarity)}</Text>
          {row.similarity.flagged === true ? (
            <Badge label="Flagged" variant="warning" />
          ) : null}
        </HStack>
      );
    },
  },
  {
    key: "evaluation",
    header: "My evaluation",
    renderCell: (row) =>
      row.myEvaluation ? (
        <VStack gap={0.5}>
          <Text hasTabularNumbers>
            {row.myEvaluation.weightedScore !== undefined
              ? `${row.myEvaluation.weightedScore.toFixed(1)} / 100`
              : "Evaluated"}
          </Text>
          <Text type="supporting" color="secondary">
            {formatDateTime(row.myEvaluation.evaluatedAt)}
          </Text>
        </VStack>
      ) : (
        <Text color="secondary">Not evaluated</Text>
      ),
  },
  {
    key: "review",
    header: "",
    renderCell: (row) => <Link href={`/expert/review/${row.id}`}>Review</Link>,
  },
];

export function ExpertQueuePage() {
  const { user } = useAuth();
  const [queueFilter, setQueueFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const state = useAsyncData<QueueRow[]>(async (_signal) => {
    const challengesPage = await challengesApi.list({ size: 50 });
    const reviewable = challengesPage.content.filter(
      (challenge): challenge is Challenge & { id: string } =>
        Boolean(challenge.id) &&
        (challenge.status === "PUBLISHED" ||
          challenge.status === "IN_PROGRESS" ||
          challenge.status === "JUDGING"),
    );

    const [submissionLists, evaluations, experts] = await Promise.all([
      Promise.all(
        reviewable.map((challenge) => submissionsApi.list(challenge.id)),
      ),
      evaluationApi.listEvaluations(),
      evaluationApi.listExperts(),
    ]);

    const myExpert = experts.find((expert) => expert.keycloakId === user?.id) ?? null;
    const isMine = (evaluation: Evaluation) =>
      Boolean(user?.id) &&
      (evaluation.expert?.keycloakId === user?.id ||
        (myExpert?.id !== undefined && evaluation.expert?.id === myExpert.id));

    const entries: { submission: Submission; challenge: Challenge }[] = [];
    submissionLists.forEach((submissions, index) => {
      const challenge = reviewable[index];
      if (!challenge) return;
      submissions.forEach((submission) => entries.push({ submission, challenge }));
    });

    const rows = await Promise.all(
      entries.map(async ({ submission, challenge }) => {
        if (!submission.id) return null;
        const submissionId = submission.id;
        const [verdict, similarity] = await Promise.all([
          submissionsApi.getVerdict(submissionId).catch(() => null),
          verificationApi.getSimilarity(submissionId).catch(() => null),
        ]);
        const myEvaluation =
          evaluations.find(
            (evaluation) => evaluation.submissionId === submissionId && isMine(evaluation),
          ) ?? null;
        return {
          id: submissionId,
          submission,
          challenge,
          verdict,
          similarity,
          myEvaluation,
        } satisfies QueueRow;
      }),
    );

    return rows.filter((row): row is QueueRow => row !== null);
  }, [user?.id]);

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      header={
        <PageHeader
          title="Review queue"
          description="Submissions from published, in-progress and judging challenges awaiting expert evaluation."
          actions={
            <Button
              label="Leaderboard"
              variant="secondary"
              size="sm"
              href="/expert/leaderboard"
            />
          }
        />
      }
      content={
        <LayoutContent role="main" padding={0}>
          <VStack gap={0}>
            <HStack gap={4} vAlign="center" padding={4} wrap="wrap">
              <SegmentedControl
                label="Queue filter"
                value={queueFilter}
                onChange={setQueueFilter}
                size="sm"
              >
                <SegmentedControlItem label="All" value="all" />
                <SegmentedControlItem label="Flagged" value="flagged" />
                <SegmentedControlItem label="Mine" value="mine" />
              </SegmentedControl>
              <Selector
                label="Submission status"
                options={STATUS_OPTIONS}
                value={statusFilter}
                onChange={setStatusFilter}
                hasClear
                placeholder="All statuses"
                size="sm"
                width={200}
              />
            </HStack>
            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No submissions to review"
              emptyDescription="There are no submissions for published, in-progress or judging challenges yet."
              skeletonRows={8}
              render={(rows) => {
                const filtered = filterRows(rows, queueFilter, statusFilter);
                if (filtered.length === 0) {
                  return (
                    <EmptyState
                      title="No submissions match these filters"
                      description="Try switching the queue filter or clearing the status filter."
                      isCompact
                    />
                  );
                }
                return (
                  <DataTable<QueueRow>
                    data={filtered}
                    columns={COLUMNS}
                    idKey={(row) => row.id}
                    emptyTitle="No submissions match these filters"
                  />
                );
              }}
            />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
