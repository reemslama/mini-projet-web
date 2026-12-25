import { useParams } from "react-router-dom";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Banner } from "@astryxdesign/core/Banner";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Icon } from "@astryxdesign/core/Icon";
import { useToast } from "@astryxdesign/core/Toast";
import { useClipboard } from "@astryxdesign/core/hooks";
import type { TableColumn } from "@astryxdesign/core/Table";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import {
  DataTable,
  ErrorNotice,
  PageHeader,
  SectionHeading,
  StateView,
  StatusBadge,
  formatDateTime,
} from "../../app/ui";
import { useAsyncData } from "../../app/view-state";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import type { Submission, Verdict } from "../../api-clients/ms3-submissions";
import { verificationApi } from "../../api-clients/ms5-verification";
import type { SimilarityReport } from "../../api-clients/ms5-verification";

type SimilarityMatch = NonNullable<SimilarityReport["matches"]>[number];

type DetailData = {
  submission: Submission;
  verdict: Verdict | null;
  verdictNotFound: boolean;
  verdictError: string | null;
  similarity: SimilarityReport | null;
  similarityError: string | null;
  verificationId: string | null;
  logs: string | null;
  logsError: string | null;
};

function errorMessage(err: unknown, fallback: string): string {
  return typeof err === "object" && err !== null && "message" in err
    ? String((err as { message: unknown }).message)
    : fallback;
}

function isNotFound(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    (err as { status?: unknown }).status === 404
  );
}

/**
 * MS5 records the verification logs URL on the verdict as
 * `/ms5/api/verifications/{verificationId}/logs`, so the verification id can
 * be recovered from that real field when it is present.
 */
function verificationIdFromLogsUrl(logsUrl?: string | null): string | null {
  if (!logsUrl) return null;
  const match = /\/verifications\/([^/?#]+)\/logs(?:[?#].*)?$/.exec(logsUrl);
  const raw = match?.[1];
  return raw ? decodeURIComponent(raw) : null;
}

async function loadSubmissionDetail(id: string): Promise<DetailData> {
  const submission = await submissionsApi.get(id);

  const [verdictResult, similarityResult] = await Promise.allSettled([
    submissionsApi.getVerdict(id),
    verificationApi.getSimilarity(id),
  ]);

  let verdict: Verdict | null = null;
  let verdictNotFound = false;
  let verdictError: string | null = null;
  if (verdictResult.status === "fulfilled") {
    verdict = verdictResult.value ?? null;
  } else if (isNotFound(verdictResult.reason)) {
    verdictNotFound = true;
  } else {
    verdictError = errorMessage(verdictResult.reason, "Verdict unavailable.");
  }

  let similarity: SimilarityReport | null = null;
  let similarityError: string | null = null;
  if (similarityResult.status === "fulfilled") {
    similarity = similarityResult.value ?? null;
  } else {
    similarityError = errorMessage(similarityResult.reason, "Similarity analysis unavailable.");
  }

  const verificationId = verificationIdFromLogsUrl(verdict?.logsUrl);
  let logs: string | null = null;
  let logsError: string | null = null;
  if (verificationId) {
    try {
      const text = await verificationApi.logs(verificationId);
      logs = text && text.length > 0 ? text : null;
    } catch (err) {
      logsError = errorMessage(err, "Verification logs unavailable.");
    }
  }

  return {
    submission,
    verdict,
    verdictNotFound,
    verdictError,
    similarity,
    similarityError,
    verificationId,
    logs,
    logsError,
  };
}

const matchColumns: TableColumn<SimilarityMatch>[] = [
  {
    key: "otherSubmissionId",
    header: "Other submission",
    renderCell: (match) =>
      match.otherSubmissionId ? (
        <Link href={`/dev/submissions/${match.otherSubmissionId}`}>
          {match.otherSubmissionId}
        </Link>
      ) : (
        <Text type="body" color="secondary">
          —
        </Text>
      ),
  },
  {
    key: "similarity",
    header: "Similarity",
    renderCell: (match) => <Text type="body">{match.similarity ?? "—"}</Text>,
  },
];

export function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const showToast = useToast();
  const { copy, isCopied } = useClipboard({ announce: "Commit SHA copied" });

  const state = useAsyncData<DetailData>(
    async () => {
      if (!id) throw new Error("No submission id was provided in the route.");
      return loadSubmissionDetail(id);
    },
    [id],
  );

  const detail = state.status === "ready" ? state.data : null;

  const handleCopyCommit = async (sha: string) => {
    const copied = await copy(sha);
    showToast({
      body: copied ? "Commit SHA copied to clipboard" : "Could not copy commit SHA",
      type: copied ? "info" : "error",
      uniqueID: "copy-commit-sha",
    });
  };

  return (
    <Layout
      height="fill"
      contentWidth={1100}
      header={
        <PageHeader
          title={detail?.submission.id ? `Submission ${detail.submission.id}` : "Submission detail"}
          description={
            detail
              ? `${detail.submission.repoUrl} · branch ${detail.submission.branch}`
              : "Inspect submission status, verdict, similarity analysis and verification logs."
          }
          actions={
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Button label="Back to overview" variant="secondary" href="/dev" />
              <Button
                label="Refresh status"
                variant="secondary"
                icon={<Icon icon={ArrowPathIcon} size="sm" />}
                isLoading={state.status === "loading"}
                onClick={state.reload}
              />
            </HStack>
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <StateView
            state={state}
            onRetry={state.reload}
            emptyTitle="Submission not found"
            emptyDescription="No submission matches this identifier."
            skeletonRows={6}
            render={(data) => {
              if (!data) return null;
              const submission = data.submission;
              const commitSha = submission.commitSha ?? null;

              const inProgressStatuses = new Set(["SUBMITTED", "QUEUED", "RUNNING", "VERIFYING"]);
              const isInProgress = Boolean(submission.status && inProgressStatuses.has(submission.status));

              return (
                <VStack gap={6}>
                  {isInProgress ? (
                    <Banner
                      status="info"
                      title="Verification in progress"
                      description="Your submission is being checked. Refresh status to see the latest result."
                    />
                  ) : null}
                  <VStack gap={4}>
                    <SectionHeading
                      title="Status"
                      description="Current submission state and frozen commit."
                      level={2}
                    />
                    <MetadataList columns={2}>
                      <MetadataListItem label="Submission ID">
                        <Code>{submission.id ?? id ?? "—"}</Code>
                      </MetadataListItem>
                      <MetadataListItem label="Status">
                        <StatusBadge status={submission.status} />
                      </MetadataListItem>
                      <MetadataListItem label="Challenge">
                        {submission.challengeId ? (
                          <Link href={`/challenges/${submission.challengeId}`}>View challenge</Link>
                        ) : (
                          <Text type="body" color="secondary">
                            —
                          </Text>
                        )}
                      </MetadataListItem>
                      <MetadataListItem label="Repository">
                        <Link href={submission.repoUrl} isExternalLink>
                          {submission.repoUrl}
                        </Link>
                      </MetadataListItem>
                      <MetadataListItem label="Branch">
                        <Code>{submission.branch}</Code>
                      </MetadataListItem>
                      <MetadataListItem label="Commit SHA">
                        {commitSha ? (
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <Code>{commitSha}</Code>
                            <Button
                              label={isCopied ? "Copied" : "Copy commit SHA"}
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                void handleCopyCommit(commitSha);
                              }}
                            />
                          </HStack>
                        ) : (
                          <Text type="body" color="secondary">
                            Not frozen yet
                          </Text>
                        )}
                      </MetadataListItem>
                      <MetadataListItem label="Submitted at">
                        {formatDateTime(submission.submittedAt)}
                      </MetadataListItem>
                    </MetadataList>
                  </VStack>

                  <VStack gap={4}>
                    <SectionHeading
                      title="Verification result"
                      description="Automated checks and the outcome for this submission."
                      level={2}
                    />
                    {data.verdictError ? (
                      <ErrorNotice message={data.verdictError} onRetry={state.reload} />
                    ) : !data.verdict ? (
                      <Banner
                        status="info"
                        title="No verification result yet"
                        description={
                          data.verdictNotFound
                            ? "No verification result has been recorded for this submission yet. Refresh status to check again."
                            : "A verification result is not available yet. Refresh status to check again."
                        }
                      />
                    ) : (
                      <MetadataList columns={2}>
                        <MetadataListItem label="Result">
                          {data.verdict.result ? (
                            <StatusBadge status={data.verdict.result} />
                          ) : (
                            <Text type="body" color="secondary">
                              —
                            </Text>
                          )}
                        </MetadataListItem>
                        <MetadataListItem label="Passed / failed / total">
                          {`${data.verdict.passed ?? "—"} / ${data.verdict.failed ?? "—"} / ${data.verdict.total ?? "—"}`}
                        </MetadataListItem>
                        <MetadataListItem label="Coverage">
                          {data.verdict.coverage ?? "—"}
                        </MetadataListItem>
                        <MetadataListItem label="Verified at">
                          {formatDateTime(data.verdict.verifiedAt)}
                        </MetadataListItem>
                        <MetadataListItem label="Logs URL">
                          {data.verdict.logsUrl ? (
                            <Link href={data.verdict.logsUrl} isExternalLink>
                              Open verification logs
                            </Link>
                          ) : (
                            <Text type="body" color="secondary">
                              —
                            </Text>
                          )}
                        </MetadataListItem>
                      </MetadataList>
                    )}
                  </VStack>

                  <VStack gap={4}>
                    <SectionHeading
                      title="Similarity check"
                      description="Signals whether this submission is unusually similar to another submission."
                      level={2}
                    />
                    {data.similarityError ? (
                      <Banner
                        status="info"
                        title="Similarity check unavailable"
                        description={data.similarityError}
                      />
                    ) : !data.similarity ? (
                      <Banner
                        status="info"
                        title="No similarity report yet"
                        description="No similarity report is available for this submission yet."
                      />
                    ) : (
                      <VStack gap={4}>
                        <MetadataList columns={2}>
                          <MetadataListItem label="Max similarity">
                            {data.similarity.maxSimilarity ?? "—"}
                          </MetadataListItem>
                          <MetadataListItem label="Flagged">
                            {data.similarity.flagged === undefined ||
                            data.similarity.flagged === null ? (
                              <Text type="body" color="secondary">
                                —
                              </Text>
                            ) : (
                              <Badge
                                label={data.similarity.flagged ? "Flagged" : "Not flagged"}
                                variant={data.similarity.flagged ? "error" : "success"}
                              />
                            )}
                          </MetadataListItem>
                          <MetadataListItem label="Analyzed at">
                            {formatDateTime(data.similarity.analyzedAt)}
                          </MetadataListItem>
                          <MetadataListItem label="Challenge">
                            {data.similarity.challengeId ? (
                              <Link href={`/challenges/${data.similarity.challengeId}`}>
                                View challenge
                              </Link>
                            ) : (
                              <Text type="body" color="secondary">
                                —
                              </Text>
                            )}
                          </MetadataListItem>
                        </MetadataList>
                        <DataTable
                          data={data.similarity.matches ?? []}
                          columns={matchColumns}
                          idKey={(match) =>
                            match.otherSubmissionId ?? `match-${match.similarity ?? "unknown"}`
                          }
                          emptyTitle="No matching submissions reported"
                        />
                      </VStack>
                    )}
                  </VStack>

                  <VStack gap={4}>
                    <SectionHeading
                      title="Verification logs"
                      description="Sandbox output from the automated verification run."
                      level={2}
                    />
                    {data.logsError ? (
                      <ErrorNotice message={data.logsError} onRetry={state.reload} />
                    ) : data.logs ? (
                      <CodeBlock
                        code={data.logs}
                        language="plaintext"
                        title="Verification logs"
                        hasCopyButton
                        width="100%"
                        maxHeight={480}
                      />
                    ) : (
                      <Banner
                        status="info"
                        title="Logs not available yet"
                        description={
                          data.verificationId
                            ? "No logs were returned for this verification run."
                            : "Logs appear after verification completes. Refresh status to check again."
                        }
                        endContent={
                          data.verdict?.logsUrl ? (
                            <Link href={data.verdict.logsUrl} isExternalLink>
                              Open logs
                            </Link>
                          ) : undefined
                        }
                      />
                    )}
                  </VStack>
                </VStack>
              );
            }}
          />
        </LayoutContent>
      }
    />
  );
}
