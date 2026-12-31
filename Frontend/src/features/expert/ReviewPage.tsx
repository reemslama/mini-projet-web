import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Layout, LayoutContent, LayoutPanel } from "../../app/ui";
import { VStack, HStack } from "../../app/ui";
import { Text } from "../../app/ui";
import { Link } from "../../app/ui";
import { Badge } from "../../app/ui";
import { Banner } from "../../app/ui";
import { Button } from "../../app/ui";
import { TextInput } from "../../app/ui";
import { TextArea } from "../../app/ui";
import { ProgressBar } from "../../app/ui";
import { List, ListItem } from "../../app/ui";
import { MetadataList, MetadataListItem } from "../../app/ui";
import { Divider } from "../../app/ui";
import { useToast } from "../../app/ui";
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
  const expert =
    data.experts.find(
      (item) => item.keycloakId === user?.id || item.keycloakId === user?.username,
    ) ?? null;
  const myEvaluation =
    data.evaluations.find(
      (evaluation) =>
        evaluation.expert?.keycloakId === user?.id ||
        evaluation.expert?.keycloakId === user?.username ||
        (expert?.id !== undefined && evaluation.expert?.id === expert.id),
    ) ?? null;
  const hasExistingEvaluation = myEvaluation !== null;
  const isPassed =
    data.submission.status === "PASSED" || data.verdict?.result === "PASS";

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
  const scoredCriteriaCount = parsedScores.filter((item) => item.value !== null).length;
  const allCriteriaScored = parsedScores.length > 0 && scoredCriteriaCount === parsedScores.length;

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
        "Enter a score between 0 and the maximum for every criterion before submitting.",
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
          title="Submission context"
          description={
            data.challenge
              ? `Reviewing a submission for ${data.challenge.title}.`
              : "Challenge details are unavailable for this submission."
          }
        />
        {data.challenge === null ? (
          <Banner
            status="warning"
            title="Challenge details unavailable"
            description="The challenge service did not return details for this submission's challenge. You can still review the submission evidence below."
          />
        ) : null}
        <MetadataList columns={2}>
          <MetadataListItem label="Challenge">
            {data.challenge?.title ?? "Unknown challenge"}
          </MetadataListItem>
          <MetadataListItem label="Challenge status">
            {data.challenge?.status ? <StatusBadge status={data.challenge.status} /> : "—"}
          </MetadataListItem>
          <MetadataListItem label="Repository">
            <Link href={data.submission.repoUrl} isExternalLink>
              {data.submission.repoUrl}
            </Link>
          </MetadataListItem>
          <MetadataListItem label="Branch">{data.submission.branch}</MetadataListItem>
          <MetadataListItem label="Submission status">
            <StatusBadge status={data.submission.status} />
          </MetadataListItem>
          <MetadataListItem label="Commit">
            {data.submission.commitSha ? (
              <Text type="code">{data.submission.commitSha}</Text>
            ) : (
              "Not provided"
            )}
          </MetadataListItem>
          <MetadataListItem label="Submitted at">
            {formatDateTime(data.submission.submittedAt)}
          </MetadataListItem>
        </MetadataList>
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading
          title="Verification outcome"
          description="Automated verification results for this submission."
        />
        {data.verdict ? (
          <VStack gap={3}>
            {data.verdict.result === "PASS" ? (
              <Banner
                status="success"
                title="Verification passed"
                description="Automated checks passed. Use the rubric below to record your expert score."
              />
            ) : null}
            {data.verdict.result === "FAIL" ? (
              <Banner
                status="warning"
                title="Verification failed"
                description="Automated checks did not pass. Review the evidence before scoring this submission."
              />
            ) : null}
            <MetadataList columns={2}>
              <MetadataListItem label="Result">
                {data.verdict.result ? (
                  <StatusBadge status={data.verdict.result} />
                ) : (
                  "No result"
                )}
              </MetadataListItem>
              <MetadataListItem label="Tests passed">
                {data.verdict.passed ?? "—"} of {data.verdict.total ?? "—"}
              </MetadataListItem>
              <MetadataListItem label="Tests failed">{data.verdict.failed ?? "—"}</MetadataListItem>
              <MetadataListItem label="Coverage">
                {data.verdict.coverage !== undefined && data.verdict.coverage !== null
                  ? String(data.verdict.coverage)
                  : "Not reported"}
              </MetadataListItem>
              <MetadataListItem label="Verified at">
                {formatDateTime(data.verdict.verifiedAt)}
              </MetadataListItem>
              <MetadataListItem label="Logs">
                {data.verdict.logsUrl ? (
                  <Link href={data.verdict.logsUrl} isExternalLink>
                    Open verification logs
                  </Link>
                ) : (
                  "No logs link"
                )}
              </MetadataListItem>
            </MetadataList>
          </VStack>
        ) : (
          <Banner
            status="info"
            title="No verification verdict yet"
            description="This submission does not have a recorded verification verdict. You can still evaluate it if the challenge rubric is available."
          />
        )}
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading
          title="Similarity check"
          description="Automated similarity signal from the verification service. Flagged submissions may need closer manual review."
        />
        {data.similarity ? (
          <MetadataList columns={2}>
            <MetadataListItem label="Highest similarity">
              {similarityPercent(data.similarity.maxSimilarity)}
            </MetadataListItem>
            <MetadataListItem label="Review signal">
              {data.similarity.flagged === undefined ? (
                "Not reported"
              ) : (
                <Badge
                  label={data.similarity.flagged ? "Flagged for review" : "No flag"}
                  variant={data.similarity.flagged ? "warning" : "success"}
                />
              )}
            </MetadataListItem>
            <MetadataListItem label="Analyzed at">
              {formatDateTime(data.similarity.analyzedAt)}
            </MetadataListItem>
            <MetadataListItem label="Matches found">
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
          title="Score this submission"
          description={
            rubric
              ? `Use the ${rubric.name ?? "challenge rubric"} to score each criterion. Your weighted score contributes to the challenge ranking.`
              : "No rubric is defined for this challenge."
          }
        />
        {rubric === null ? (
          <Banner
            status="info"
            title="No rubric available"
            description="This challenge has no evaluation rubric yet, so an evaluation cannot be submitted."
          />
        ) : null}
        {rubric && !isPassed ? (
          <Banner
            status="warning"
            title="Verification PASS required"
            description="Only submissions with a PASS verification verdict can be scored. This submission is not eligible for expert evaluation yet."
          />
        ) : null}
        {rubric && isPassed && !expert ? (
          <Banner
            status="warning"
            title="Expert profile required"
            description="No expert profile is linked to your account. An administrator must register your expert profile before you can submit scores."
          />
        ) : null}
        {rubric && expert && criteria.length === 0 ? (
          <Banner
            status="warning"
            title="Rubric has no criteria"
            description="The rubric exists but contains no scoring criteria, so there is nothing to score."
          />
        ) : null}
        {rubric && isPassed && expert && criteria.length > 0 ? (
          <VStack gap={4}>
            {hasExistingEvaluation && myEvaluation ? (
              <VStack gap={3}>
                <Banner
                  status="success"
                  title="Your evaluation was submitted"
                  description={`Recorded ${formatDateTime(myEvaluation.evaluatedAt)}${
                    myEvaluation.weightedScore !== undefined
                      ? ` with a weighted score of ${myEvaluation.weightedScore.toFixed(1)} out of 100.`
                      : "."
                  }`}
                />
                <MetadataList columns={2}>
                  <MetadataListItem label="Your weighted score">
                    {myEvaluation.weightedScore !== undefined
                      ? `${myEvaluation.weightedScore.toFixed(1)} / 100`
                      : "—"}
                  </MetadataListItem>
                  <MetadataListItem label="Evaluated at">
                    {formatDateTime(myEvaluation.evaluatedAt)}
                  </MetadataListItem>
                  <MetadataListItem label="Your comment">
                    {myEvaluation.comment ?? "No comment provided"}
                  </MetadataListItem>
                </MetadataList>
                <Text type="supporting" color="secondary">
                  Scores cannot be edited after submission.
                </Text>
              </VStack>
            ) : (
              <VStack gap={4}>
                <VStack gap={4}>
                  {criteria.map((criterion, index) => {
                    const key = criterionKey(criterion, index);
                    return (
                      <TextInput
                        key={key}
                        label={`${criterion.label} (0–${criterion.maxScore})`}
                        description={`Weight: ${criterion.weight}% of the final score. Enter a whole or decimal score within the allowed range.`}
                        value={scores[key] ?? ""}
                        onChange={(value) =>
                          setScores((previous) => ({ ...previous, [key]: value }))
                        }
                        inputMode="decimal"
                        placeholder={`Score out of ${criterion.maxScore}`}
                        isRequired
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
                    <Text type="supporting" color="secondary">
                      {allCriteriaScored
                        ? "Preview uses all entered criterion scores and their weights. Submitting saves your evaluation."
                        : `Preview uses ${scoredCriteriaCount} of ${parsedScores.length} scored criteria. Missing scores count as 0 until entered.`}
                    </Text>
                  </VStack>
                  <TextArea
                    label="Comment"
                    value={comment}
                    onChange={setComment}
                    isOptional
                    rows={3}
                    placeholder="Share clear feedback about strengths, issues, or next steps"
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
                    onClick={() => void handleSubmit()}
                  />
                  <Text type="supporting" color="secondary">
                    Scores can’t be edited after submission.
                  </Text>
                </HStack>
              </VStack>
            )}
          </VStack>
        ) : null}
      </VStack>

      <Divider />

      <VStack gap={3}>
        <SectionHeading
          title="All evaluations"
          description="All expert evaluations recorded for this submission."
        />
        {data.evaluations.length === 0 ? (
          <Text type="supporting" color="secondary">
            No evaluations recorded yet. Your score will appear here after you submit it.
          </Text>
        ) : (
          <List hasDividers density="balanced">
            {data.evaluations.map((evaluation, index) => (
              <ListItem
                key={evaluation.id ?? `${evaluation.expert?.id ?? "expert"}-${index}`}
                label={evaluation.expert?.displayName ?? "Expert evaluator"}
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
          title="Challenge ranking"
          level={3}
          description="Current weighted average scores for this challenge."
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
                label={`Rank #${entry.rank ?? index + 1}`}
                description={
                  entry.evaluationsCount !== undefined
                    ? `${entry.evaluationsCount} evaluation${entry.evaluationsCount === 1 ? "" : "s"}`
                    : undefined
                }
                endContent={
                  <Text hasTabularNumbers>
                    {entry.averageScore !== undefined
                      ? `${entry.averageScore.toFixed(1)} / 100`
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
          title="Declared winners"
          level={3}
          description="Final winners recorded for this challenge."
        />
        {data.winners.length === 0 ? (
          <Text type="supporting" color="secondary">
            No winners have been declared yet.
          </Text>
        ) : (
          <List hasDividers density="compact">
            {data.winners.map((winner, index) => {
              const rank = winner.rank ?? index + 1;
              const placeLabel =
                rank === 1 ? "1st place" : rank === 2 ? "2nd place" : rank === 3 ? "3rd place" : `Place ${rank}`;
              return (
                <ListItem
                  key={winner.id ?? winner.submissionId ?? `winner-${index}`}
                  label={placeLabel}
                  description={winner.prizeAmount !== undefined ? `Prize: ${formatCurrency(winner.prizeAmount)}` : "Prize not recorded"}
                  endContent={
                    <Text hasTabularNumbers>
                      {winner.score !== undefined ? `${winner.score.toFixed(1)} / 100` : "Score unavailable"}
                    </Text>
                  }
                />
              );
            })}
          </List>
        )}
        {data.winners.length === 0 ? (
          <VStack gap={2}>
            <HStack gap={3} vAlign="center" wrap="wrap">
              <Button
                label="Declare winners"
                variant="secondary"
                size="sm"
                onClick={() => setIsConfirmOpen(true)}
                isDisabled={data.leaderboard.length === 0}
              />
            </HStack>
            <Text type="supporting" color="secondary">
              {data.leaderboard.length === 0
                ? "Winners can be declared after scored submissions appear on the leaderboard."
                : "Records the top 3 ranked submissions as winners for this challenge. This action cannot be undone."}
            </Text>
          </VStack>
        ) : (
          <Text type="supporting" color="secondary">
            Winners are already recorded for this challenge.
          </Text>
        )}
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
          description="Other submissions with overlapping content."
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
                      Open matching submission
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
        description="This computes the top 3 from the weighted leaderboard and records them as winners. This action cannot be undone."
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
        evaluationApi.leaderboard(challengeId).catch(() => [] as LeaderboardEntry[]),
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
              ? state.data.challenge?.title ?? "Submission review"
              : "Review submission context, verification, and scoring."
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
