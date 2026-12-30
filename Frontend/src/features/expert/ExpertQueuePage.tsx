import { useState } from "react";
import { Layout, LayoutContent } from "../../app/ui";
import { VStack, HStack } from "../../app/ui";
import { Text } from "../../app/ui";
import { Link } from "../../app/ui";
import { Badge } from "../../app/ui";
import { Button } from "../../app/ui";
import { EmptyState } from "../../app/ui";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "../../app/ui";
import { Selector } from "../../app/ui";
import type { TableColumn } from "../../app/ui";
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
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "VERIFYING", label: "Verifying" },
  { value: "PASSED", label: "Passed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

function similarityPercent(value?: number): string {
  if (typeof value !== "number") return "—";
  return `${Math.round(value * 100)}%`;
}

function queuePriority(row: QueueRow): number {
  const flagged = row.similarity?.flagged === true ? 0 : 1;
  const needsReview = row.myEvaluation ? 1 : 0;
  return flagged * 2 + needsReview;
}

function filterRows(
  rows: QueueRow[],
  queueFilter: string,
  statusFilter: string | null,
): QueueRow[] {
  return rows.filter((row) => {
    if (queueFilter === "needs-review" && row.myEvaluation) return false;
    if (queueFilter === "flagged" && row.similarity?.flagged !== true) return false;
    if (queueFilter === "mine" && !row.myEvaluation) return false;
    if (statusFilter && row.submission.status !== statusFilter) return false;
    return true;
  });
}

function queueEmptyDescription(queueFilter: string, statusFilter: string | null): string {
  if (queueFilter === "flagged" && statusFilter) {
    return "No flagged submissions match the selected status. Clear a filter to see more submissions.";
  }
  if (queueFilter === "flagged") {
    return "No submissions are currently flagged for similarity review.";
  }
  if (queueFilter === "mine" && statusFilter) {
    return "You have no reviewed submissions with the selected status.";
  }
  if (queueFilter === "mine") {
    return "You have not reviewed any submissions in this queue yet.";
  }
  if (queueFilter === "needs-review" && statusFilter) {
    return "No submissions need your review for the selected status.";
  }
  if (queueFilter === "needs-review") {
    return "Nothing needs your review right now. Check back when new submissions arrive.";
  }
  if (statusFilter) {
    return "No submissions match the selected status. Clear the filter to see all queue items.";
  }
  return "No submissions are available for review in active challenges.";
}

const COLUMNS: TableColumn<QueueRow>[] = [
  {
    key: "priority",
    header: "Priority",
    renderCell: (row) => {
      if (row.similarity?.flagged === true) {
        return <Badge label="Flagged for review" variant="warning" />;
      }
      if (!row.myEvaluation) {
        return <Badge label="Needs review" variant="info" />;
      }
      return <Badge label="Reviewed" variant="success" />;
    },
  },
  {
    key: "repo",
    header: "Repository",
    renderCell: (row) => (
      <VStack gap={0.5}>
        <Link href={row.submission.repoUrl} isExternalLink>
          {row.submission.repoUrl}
        </Link>
        <Text type="supporting" color="secondary">
          Branch: {row.submission.branch}
        </Text>
      </VStack>
    ),
  },
  {
    key: "challenge",
    header: "Challenge",
    renderCell: (row) => (
      <VStack gap={0.5}>
        <Text>{row.challenge.title}</Text>
        <Text type="supporting" color="secondary">
          Submitted {formatDateTime(row.submission.submittedAt)}
        </Text>
      </VStack>
    ),
  },
  {
    key: "status",
    header: "Submission status",
    renderCell: (row) => <StatusBadge status={row.submission.status} />,
  },
  {
    key: "verdict",
    header: "Verification",
    renderCell: (row) =>
      row.verdict?.result ? (
        <StatusBadge status={row.verdict.result} />
      ) : (
        <Text color="secondary">No verdict</Text>
      ),
  },
  {
    key: "similarity",
    header: "Similarity",
    align: "end",
    renderCell: (row) => {
      if (!row.similarity) return <Text color="secondary">Unavailable</Text>;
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
    header: "Your review",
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
        <Badge label="Needs review" variant="info" />
      ),
  },
  {
    key: "review",
    header: "",
    renderCell: (row) => <Link href={`/expert/review/${row.id}`}>Open review</Link>,
  },
];

export function ExpertQueuePage() {
  const { user } = useAuth();
  const [queueFilter, setQueueFilter] = useState("needs-review");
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

    const myExpert =
      experts.find(
        (expert) =>
          expert.keycloakId === user?.id || expert.keycloakId === user?.username,
      ) ?? null;
    const isMine = (evaluation: Evaluation) =>
      Boolean(user?.id) &&
      (evaluation.expert?.keycloakId === user?.id ||
        evaluation.expert?.keycloakId === user?.username ||
        (myExpert?.id !== undefined && evaluation.expert?.id === myExpert.id));

    const entries: { submission: Submission; challenge: Challenge }[] = [];
    submissionLists.forEach((submissions, index) => {
      const challenge = reviewable[index];
      if (!challenge) return;
      submissions
        .filter((submission) => submission.status === "PASSED")
        .forEach((submission) => entries.push({ submission, challenge }));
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

    return rows
      .filter((row): row is QueueRow => row !== null)
      .sort((a, b) => {
        const priority = queuePriority(a) - queuePriority(b);
        if (priority !== 0) return priority;
        const aTime = a.submission.submittedAt ? new Date(a.submission.submittedAt).getTime() : 0;
        const bTime = b.submission.submittedAt ? new Date(b.submission.submittedAt).getTime() : 0;
        return bTime - aTime;
      });
  }, [user?.id]);

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      header={
        <PageHeader
          title="Review queue"
          description="Prioritized submissions from published, in-progress, and judging challenges. Flagged and unreviewed submissions appear first."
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
        <LayoutContent role="main" padding={6}>
          <VStack gap={4}>
            <HStack gap={4} vAlign="end" wrap="wrap">
              <SegmentedControl
                label="Queue"
                value={queueFilter}
                onChange={setQueueFilter}
                size="sm"
              >
                <SegmentedControlItem label="Needs review" value="needs-review" />
                <SegmentedControlItem label="Flagged" value="flagged" />
                <SegmentedControlItem label="Reviewed by me" value="mine" />
                <SegmentedControlItem label="All" value="all" />
              </SegmentedControl>
              <Selector
                label="Submission status"
                options={STATUS_OPTIONS}
                value={statusFilter}
                onChange={(value) => setStatusFilter(value)}
                hasClear
                placeholder="All statuses"
                size="sm"
                width={220}
              />
            </HStack>
            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No submissions to review"
              emptyDescription="There are no submissions for published, in-progress, or judging challenges yet."
              skeletonRows={8}
              render={(rows) => {
                const filtered = filterRows(rows, queueFilter, statusFilter);
                const needsReviewCount = rows.filter((row) => !row.myEvaluation).length;
                const flaggedCount = rows.filter((row) => row.similarity?.flagged === true).length;
                if (filtered.length === 0) {
                  return (
                    <VStack gap={3}>
                      <Text type="supporting" color="secondary">
                        {needsReviewCount} need review · {flaggedCount} flagged · {rows.length} total
                      </Text>
                      <EmptyState
                        title="No submissions match these filters"
                        description={queueEmptyDescription(queueFilter, statusFilter)}
                        isCompact
                      />
                    </VStack>
                  );
                }
                return (
                  <VStack gap={3}>
                    <Text type="supporting" color="secondary">
                      Showing {filtered.length} of {rows.length} submissions · {needsReviewCount} need review · {flaggedCount} flagged
                    </Text>
                    <DataTable<QueueRow>
                      data={filtered}
                      columns={COLUMNS}
                      idKey={(row) => row.id}
                      emptyTitle="No submissions match these filters"
                    />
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
