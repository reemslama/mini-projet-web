import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Layout, LayoutContent, LayoutPanel } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Divider } from "@astryxdesign/core/Divider";
import { useToast } from "@astryxdesign/core/Toast";
import {
  PageHeader,
  SectionHeading,
  StateView,
  ConfirmAction,
  StatusBadge,
  formatDateTime,
  formatCurrency,
} from "../../app/ui";
import { useAction, useAsyncData } from "../../app/view-state";
import { useAuth } from "../../core/auth/auth";
import { challengesApi, type Challenge } from "../../api-clients/ms1-challenges";
import {
  submissionsApi,
  type Submission,
  type Verdict,
} from "../../api-clients/ms3-submissions";
import {
  evaluationApi,
  type Evaluation,
  type Expert,
  type LeaderboardEntry,
  type Rubric,
  type RubricCriterion,
  type Winner,
} from "../../api-clients/ms4-evaluation";
import {
  verificationApi,
  type SimilarityReport,
} from "../../api-clients/ms5-verification";

type ReviewData = {
  submission: Submission;
  verdict: Verdict | null;
  similarity: SimilarityReport | null;
  challenge: Challenge | null;
  rubrics: Rubric[];
  evaluations: Evaluation[];
  experts: Expert[];
  leaderboard: LeaderboardEntry[];
  winners: Winner[];
};

function similarityPercent(value?: number): string {
  if (typeof value !== "number") return "—";
  return `${Math.round(value * 100)}%`;
}

function criterionKey(criterion: RubricCriterion, index: number): string {
  return criterion.id ?? `${criterion.label}-${index}`;
}

function ReviewWorkspace({
  data,
  submissionId,
  onReload,
}: {
  data: ReviewData;
  submissionId: string;
  onReload: () => void;
}) {
  const { user } = useAuth();
  const showToast = useToast();
  const { isPending, error, run } = useAction();

  const rubric = data.rubrics[0] ?? null;
  const criteria = rubric?.criteria ?? [];
  const expert = data.experts.find((item) => item.keycloakId === user?.id) ?? null;
  const myEvaluation =
    data.evaluations.find(
      (evaluation) =>
        evaluation.expert?.keycloakId === user?.id ||
        (expert?.id !== undefined && evaluation.expert?.id === expert.id),
    ) ?? null;
  const hasExistingEvaluation = myEvaluation !== null;

  const [scores, setScores] = useState<Record<string, string>>({});
  const [comment, setComment] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setScores({});
    setComment("");
    setValidationError(null);
  }, [data.submission.id]);

  const parsedScores = criteria.map((criterion, index) => {
    const key = criterionKey(criterion, index);
    const raw = scores[key] ?? "";
    const numeric = Number(raw);
    const value = raw.trim() === "" || Number.isNaN(numeric) ? null : numeric;
    return { criterion, index, key, value };
  });

  const weightedPreview = parsedScores.reduce((sum, item) => {
    if (item.value === null) return sum;
    const maxScore = item.criterion.maxScore;
    if (maxScore <= 0) return sum;
    return sum + (item.value / maxScore) * item.criterion.weight;
  }, 0);

  const handleSubmit = async () => {
    if (hasExistingEvaluation) return;
    if (!expert || !expert.id || !rubric || !rubric.id) return;
    const invalid = parsedScores.some(
      (item) =>
        item.value === null ||
        item.criterion.maxScore <= 0 ||
        item.value < 0 ||
        item.value > item.criterion.maxScore,
    );
    if (invalid) {
      setValidationError(
        "Enter a numeric score between 0 and the maximum for every criterion.",
      );
      return;
    }
    setValidationError(null);
    const expertId = expert.id;
    const rubricId = rubric.id;
    const ok = await run(() =>
      evaluationApi.createEvaluation({
        submissionId: data.submission.id ?? submissionId,
        expert: { id: expertId },
        rubric: { id: rubricId },
        scores: parsedScores.map((item) => ({
          criterionLabel: item.criterion.label,
          score: item.value as number,
        })),
        comment: comment.trim() ? comment.trim() : undefined,
      }),
    );
    if (ok) {
      showToast({
        body: "Evaluation submitted",
        uniqueID: `evaluation-${submissionId}`,
      });
      setScores({});
      setComment("");
      onReload();
    }
  };

  return (
    <VStack gap={6}>
      <VStack gap={3}>
        <SectionHeading
          title="Submission"
          description={
            data.challenge
              ? `${data.challenge.title} · ${data.challenge.status ?? "Status unknown"}`
              : "Challenge details unavailable."
          }
        />
        {data.challenge === null ? (
          <Banner
            status="warning"
            title="Challenge details unavailable"
            description="The challenge service did not return details for this submission's challenge."
          />
        ) : null}
        <MetadataList columns={2}>
          <MetadataListItem label="Repository">
            <Link href={data.submission.repoUrl} isExternalLink>
              {data.submission.repoUrl}
            </Link>
          </MetadataListItem>
          <MetadataListItem label="Branch">{data.submission.branch}</MetadataListItem>
          <MetadataListItem label="Status">
            <StatusBadge status={data.submission.status} />
          </MetadataListItem>
          <MetadataListItem label="Commit SHA">
            {data.submission.commitSha ? (
              <Text type="code">{data.submission.commitSha}</Text>
            ) : (
              "—"
            )}
          </MetadataListItem>
          <MetadataListItem label="Submitted at">
            {formatDateTime(data.submission.submittedAt)}
          </MetadataListItem>
          <MetadataListItem label="Applicant ID">
            {data.submission.applicantId}
          </MetadataListItem>
          <MetadataListItem label="Submission ID">
            {data.submission.id ?? submissionId}
          </MetadataListItem>
          <MetadataListItem label="Challenge">
            {data.challenge?.title ?? data.submission.challengeId}
          </MetadataListItem>
        </MetadataList>
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading title="Verification verdict" />
        {data.verdict ? (
          <MetadataList columns={2}>
            <MetadataListItem label="Result">
              {data.verdict.result ? (
                <StatusBadge status={data.verdict.result} />
              ) : (
                "—"
              )}
            </MetadataListItem>
            <MetadataListItem label="Passed / Failed / Total">
              {`${data.verdict.passed ?? "—"} / ${data.verdict.failed ?? "—"} / ${data.verdict.total ?? "—"}`}
            </MetadataListItem>
            <MetadataListItem label="Coverage">
              {data.verdict.coverage !== undefined && data.verdict.coverage !== null
                ? String(data.verdict.coverage)
                : "—"}
            </MetadataListItem>
            <MetadataListItem label="Verified at">
              {formatDateTime(data.verdict.verifiedAt)}
            </MetadataListItem>
            <MetadataListItem label="Logs">
              {data.verdict.logsUrl ? (
                <Link href={data.verdict.logsUrl} isExternalLink>
                  Open logs
                </Link>
              ) : (
                "—"
              )}
            </MetadataListItem>
          </MetadataList>
        ) : (
          <Banner
            status="info"
            title="No verdict recorded"
            description="The submission service has no verification verdict for this submission yet."
          />
        )}
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading
          title="Similarity check"
          description="Plagiarism similarity report from the verification service."
        />
        {data.similarity ? (
          <MetadataList columns={2}>
            <MetadataListItem label="Max similarity">
              {similarityPercent(data.similarity.maxSimilarity)}
            </MetadataListItem>
            <MetadataListItem label="Flagged">
              {data.similarity.flagged === undefined ? (
                "—"
              ) : (
                <Badge
                  label={data.similarity.flagged ? "Flagged" : "Not flagged"}
                  variant={data.similarity.flagged ? "warning" : "success"}
                />
              )}
            </MetadataListItem>
            <MetadataListItem label="Analyzed at">
              {formatDateTime(data.similarity.analyzedAt)}
            </MetadataListItem>
            <MetadataListItem label="Matches">
              {data.similarity.matches?.length ?? 0}
            </MetadataListItem>
          </MetadataList>
        ) : (
          <Banner
            status="warning"
            title="Similarity report unavailable"
            description="The verification service did not return a similarity report for this submission."
          />
        )}
      </VStack>

      <Divider />

      <VStack gap={4}>
        <SectionHeading
          title="Rubric evaluation"
          description={
            rubric ? rubric.name ?? "Evaluation rubric" : "No rubric is defined for this challenge."
          }
        />
        {rubric === null ? (
          <Banner
            status="info"
            title="No rubric available"
            description="This challenge has no evaluation rubric yet, so an evaluation cannot be submitted."
          />
        ) : null}
        {rubric && !expert ? (
          <Banner
            status="warning"
            title="No expert profile linked to your account"
            description="No MS4 expert record matches your Keycloak account id. Ask an administrator to register an expert profile before scoring submissions."
          />
        ) : null}
        {rubric && expert && criteria.length === 0 ? (
          <Banner
            status="warning"
            title="Rubric has no criteria"
            description="The rubric exists but contains no scoring criteria, so there is nothing to score."
          />
        ) : null}
        {rubric && expert && criteria.length > 0 ? (
          <VStack gap={4}>
            {hasExistingEvaluation && myEvaluation ? (
              <VStack gap={3}>
                <Banner
                  status="info"
                  title="You already evaluated this submission"
                  description={`Recorded ${formatDateTime(myEvaluation.evaluatedAt)}${
                    myEvaluation.weightedScore !== undefined
                      ? ` with a weighted score of ${myEvaluation.weightedScore.toFixed(1)} / 100`
                      : ""
                  }.`}
                />
                <MetadataList columns={2}>
                  <MetadataListItem label="Weighted score">
                    {myEvaluation.weightedScore !== undefined
                      ? `${myEvaluation.weightedScore.toFixed(1)} / 100`
                      : "—"}
                  </MetadataListItem>
                  <MetadataListItem label="Evaluated at">
                    {formatDateTime(myEvaluation.evaluatedAt)}
                  </MetadataListItem>
                  <MetadataListItem label="Comment">
                    {myEvaluation.comment ?? "—"}
                  </MetadataListItem>
                </MetadataList>
              </VStack>
            ) : null}
            <VStack gap={4}>
              {criteria.map((criterion, index) => {
                const key = criterionKey(criterion, index);
                return (
                  <TextInput
                    key={key}
                    label={`${criterion.label} (max ${criterion.maxScore})`}
                    description={`Weight: ${criterion.weight}%`}
                    value={scores[key] ?? ""}
                    onChange={(value) =>
                      setScores((previous) => ({ ...previous, [key]: value }))
                    }
                    inputMode="decimal"
                    placeholder={`Score out of ${criterion.maxScore}`}
                    isDisabled={hasExistingEvaluation}
                    width={280}
                  />
                );
              })}
              <VStack gap={2}>
                <HStack gap={4} vAlign="center" hAlign="between" wrap="wrap">
                  <Text type="label">Weighted score preview</Text>
                  <Text type="label" hasTabularNumbers>
                    {weightedPreview.toFixed(1)} / 100
                  </Text>
                </HStack>
                <ProgressBar
                  label="Weighted score preview"
                  isLabelHidden
                  value={Math.min(100, Math.max(0, weightedPreview))}
                  max={100}
                  hasValueLabel
                />
              </VStack>
              <TextArea
                label="Comment"
                value={comment}
                onChange={setComment}
                isOptional
                rows={3}
                isDisabled={hasExistingEvaluation}
                placeholder="Feedback for the submission"
              />
            </VStack>
            {validationError ? (
              <Banner
                status="error"
                title="Check the scores"
                description={validationError}
              />
            ) : null}
            {error ? (
              <Banner
                status="error"
                title="Could not submit evaluation"
                description={error}
              />
            ) : null}
            <HStack gap={3} vAlign="center" wrap="wrap">
              <Button
                label="Submit evaluation"
                variant="primary"
                isLoading={isPending}
                isDisabled={hasExistingEvaluation}
                onClick={() => void handleSubmit()}
              />
              {hasExistingEvaluation ? (
                <Text type="supporting" color="secondary">
                  An evaluation from your expert profile already exists for this submission.
                </Text>
              ) : null}
            </HStack>
          </VStack>
        ) : null}
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading
          title="Evaluations for this submission"
          description="All expert evaluations recorded for this submission."
        />
        {data.evaluations.length === 0 ? (
          <Text type="supporting" color="secondary">
            No evaluations have been recorded for this submission yet.
          </Text>
        ) : (
          <List hasDividers density="balanced">
            {data.evaluations.map((evaluation, index) => (
              <ListItem
                key={evaluation.id ?? `${evaluation.expert?.id ?? "expert"}-${index}`}
                label={evaluation.expert?.displayName ?? "Unknown expert"}
                description={
                  evaluation.comment
                    ? `${evaluation.comment} · ${formatDateTime(evaluation.evaluatedAt)}`
                    : formatDateTime(evaluation.evaluatedAt)
                }
                endContent={
                  <Text hasTabularNumbers>
                    {evaluation.weightedScore !== undefined
                      ? `${evaluation.weightedScore.toFixed(1)} / 100`
                      : "—"}
                  </Text>
                }
              />
            ))}
          </List>
        )}
      </VStack>
    </VStack>
  );
}

function ReviewRail({
  data,
  onReload,
}: {
  data: ReviewData;
  onReload: () => void;
}) {
  const showToast = useToast();
  const { isPending, error, run } = useAction();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const challengeId = data.submission.challengeId;
  const matches = data.similarity?.matches ?? [];

  const handleDeclareWinners = async () => {
    const ok = await run(() => evaluationApi.declareWinners(challengeId));
    if (ok) {
      showToast({
        body: "Winners declared",
        uniqueID: `winners-${challengeId}`,
      });
      setIsConfirmOpen(false);
      onReload();
    }
  };

  return (
    <VStack gap={6}>
      <VStack gap={3}>
        <SectionHeading
          title="Leaderboard"
          level={3}
          description="Weighted average scores for this challenge."
        />
        {data.leaderboard.length === 0 ? (
          <Text type="supporting" color="secondary">
            No leaderboard entries yet.
          </Text>
        ) : (
          <List hasDividers density="compact">
            {data.leaderboard.map((entry, index) => (
              <ListItem
                key={entry.submissionId ?? `leaderboard-${index}`}
                label={`#${entry.rank ?? index + 1} · ${entry.submissionId ?? "Unknown submission"}`}
                description={
                  entry.applicantId ? `Applicant ${entry.applicantId}` : undefined
                }
                endContent={
                  <Text hasTabularNumbers>
                    {entry.averageScore !== undefined
                      ? entry.averageScore.toFixed(1)
                      : "—"}
                  </Text>
                }
              />
            ))}
          </List>
        )}
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading
          title="Winners"
          level={3}
          description="Declared winners for this challenge."
        />
        {data.winners.length === 0 ? (
          <Text type="supporting" color="secondary">
            No winners have been declared yet.
          </Text>
        ) : (
          <List hasDividers density="compact">
            {data.winners.map((winner, index) => (
              <ListItem
                key={winner.id ?? winner.submissionId ?? `winner-${index}`}
                label={`#${winner.rank ?? index + 1} · ${winner.submissionId ?? "Unknown submission"}`}
                description={
                  winner.applicantId ? `Applicant ${winner.applicantId}` : undefined
                }
                endContent={
                  <VStack gap={0.5}>
                    <Text hasTabularNumbers>
                      {winner.score !== undefined ? winner.score.toFixed(1) : "—"}
                    </Text>
                    {winner.prizeAmount !== undefined ? (
                      <Text type="supporting" color="secondary">
                        {formatCurrency(winner.prizeAmount)}
                      </Text>
                    ) : null}
                  </VStack>
                }
              />
            ))}
          </List>
        )}
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button
            label="Declare winners"
            variant="secondary"
            size="sm"
            onClick={() => setIsConfirmOpen(true)}
          />
        </HStack>
        {error ? (
          <Banner
            status="error"
            title="Could not declare winners"
            description={error}
          />
        ) : null}
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading
          title="Similarity matches"
          level={3}
          description="Submissions with overlapping content."
        />
        {data.similarity === null ? (
          <Text type="supporting" color="secondary">
            Similarity report unavailable.
          </Text>
        ) : matches.length === 0 ? (
          <Text type="supporting" color="secondary">
            No similar submissions detected.
          </Text>
        ) : (
          <List hasDividers density="compact">
            {matches.map((match, index) => (
              <ListItem
                key={match.otherSubmissionId ?? `match-${index}`}
                label={
                  match.otherSubmissionId ? (
                    <Link href={`/expert/review/${match.otherSubmissionId}`}>
                      {match.otherSubmissionId}
                    </Link>
                  ) : (
                    "Unknown submission"
                  )
                }
                endContent={
                  <Text hasTabularNumbers>
                    {similarityPercent(match.similarity)}
                  </Text>
                }
              />
            ))}
          </List>
        )}
      </VStack>

      <ConfirmAction
        isOpen={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="Declare winners for this challenge?"
        description="This computes the top 3 from the weighted leaderboard and locks them as winners. This cannot be undone."
        actionLabel="Declare winners"
        actionVariant="primary"
        onAction={handleDeclareWinners}
        isActionLoading={isPending}
      />
    </VStack>
  );
}

export function ReviewPage() {
  const { id } = useParams<{ id: string }>();

  const state = useAsyncData<ReviewData>(async (_signal) => {
    if (!id) {
      throw new Error("Submission id is missing from the route.");
    }
    const submission = await submissionsApi.get(id);
    const challengeId = submission.challengeId;
    const [verdict, similarity, challenge, rubrics, evaluations, experts, leaderboard, winners] =
      await Promise.all([
        submissionsApi.getVerdict(id).catch(() => null),
        verificationApi.getSimilarity(id).catch(() => null),
        challengesApi.get(challengeId).catch(() => null),
        evaluationApi.listRubrics(challengeId),
        evaluationApi.listEvaluations(),
        evaluationApi.listExperts(),
        evaluationApi.leaderboard(challengeId),
        evaluationApi.getWinners(challengeId).catch(() => [] as Winner[]),
      ]);
    return {
      submission,
      verdict,
      similarity,
      challenge,
      rubrics,
      evaluations: evaluations.filter(
        (evaluation) => evaluation.submissionId === (submission.id ?? id),
      ),
      experts,
      leaderboard,
      winners,
    };
  }, [id]);

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      header={
        <PageHeader
          title="Review submission"
          description={
            state.status === "ready"
              ? state.data.challenge?.title ?? state.data.submission.challengeId
              : "Submission details, verification and expert evaluation."
          }
          actions={
            <Button
              label="Back to queue"
              variant="secondary"
              size="sm"
              href="/expert"
            />
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <StateView
            state={state}
            onRetry={state.reload}
            emptyTitle="Submission not found"
            emptyDescription="No submission data is available for this review."
            skeletonRows={8}
            render={(data) => (
              <ReviewWorkspace
                data={data}
                submissionId={id ?? data.submission.id ?? ""}
                onReload={state.reload}
              />
            )}
          />
        </LayoutContent>
      }
      end={
        state.status === "ready" ? (
          <LayoutPanel
            width={340}
            padding={6}
            role="complementary"
            hasDivider
            label="Challenge context"
          >
            <ReviewRail data={state.data} onReload={state.reload} />
          </LayoutPanel>
        ) : undefined
      }
    />
  );
}
