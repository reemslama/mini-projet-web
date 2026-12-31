import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout, LayoutContent } from "../../app/ui";
import { VStack, HStack } from "../../app/ui";
import { Grid } from "../../app/ui";
import { Card } from "../../app/ui";
import { Banner } from "../../app/ui";
import { Button } from "../../app/ui";
import { Selector } from "../../app/ui";
import { Text } from "../../app/ui";
import { TextInput } from "../../app/ui";
import { EmptyState } from "../../app/ui";
import { useToast } from "../../app/ui";
import {
  ConfirmAction,
  ErrorNotice,
  PageHeader,
  SectionHeading,
  StateView,
} from "../../app/ui";
import { useAction, useAsyncData } from "../../app/view-state";
import { useAuth } from "../../core/auth/auth";
import { challengesApi } from "../../api-clients/ms1-challenges";
import { participantsApi } from "../../api-clients/ms2-participants";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import type { Submission } from "../../api-clients/ms3-submissions";

type EligibleChallenge = {
  challengeId: string;
  title: string;
  applicationId?: string;
  type?: string;
  statut?: string;
};

type NewSubmissionData = {
  eligible: EligibleChallenge[];
  challengesError: string | null;
  githubUsername: string | null;
};

type GithubBranch = { name: string; commitSha: string };
type GithubCommit = { sha: string; label: string };

const ELIGIBLE_STATUSES = new Set(["VALIDEE", "VERIFIEE", "GAGNANTE"]);
const GITHUB_URL_PATTERN =
  /^https?:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?\/?$/;
const COMMIT_SHA_PATTERN = /^[0-9a-fA-F]{7,40}$/;

function errorMessage(err: unknown, fallback: string): string {
  return typeof err === "object" && err !== null && "message" in err
    ? String((err as { message: unknown }).message)
    : fallback;
}

function parseGithubRepo(url: string): { owner: string; repo: string } | null {
  const match = url.trim().match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  if (!match) return null;
  return { owner: match[1], repo: match[2] };
}

async function loadEligibleChallenges(backendUserId: string): Promise<NewSubmissionData> {
  const [applications, profile] = await Promise.all([
    participantsApi.listApplications({ deposantId: backendUserId }),
    participantsApi.getParticipant(backendUserId).catch(() => null),
  ]);

  let titles: Record<string, string> = {};
  let challengesError: string | null = null;
  try {
    const page = await challengesApi.list({ size: 100 });
    titles = {};
    for (const challenge of page.content) {
      if (challenge.id) titles[challenge.id] = challenge.title;
    }
  } catch (err) {
    challengesError = errorMessage(err, "Challenge catalog unavailable.");
  }

  const seen = new Set<string>();
  const eligible: EligibleChallenge[] = [];
  for (const application of applications) {
    if (!application.challengeId) continue;
    if (!application.statut || !ELIGIBLE_STATUSES.has(application.statut)) continue;
    if (seen.has(application.challengeId)) continue;
    seen.add(application.challengeId);
    eligible.push({
      challengeId: application.challengeId,
      title: titles[application.challengeId] ?? application.challengeId,
      applicationId: application.id,
      type: application.type,
      statut: application.statut,
    });
  }

  return { eligible, challengesError, githubUsername: profile?.githubUsername?.trim() || null };
}

export function SubmissionNewPage() {
  const { user } = useAuth();
  const backendUserId =
    user?.backendUserId !== undefined && user?.backendUserId !== null
      ? String(user.backendUserId)
      : null;

  const navigate = useNavigate();
  const showToast = useToast();
  const createAction = useAction();
  const submitAction = useAction();

  const [challengeId, setChallengeId] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [commitSha, setCommitSha] = useState("");
  const [deadline, setDeadline] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [created, setCreated] = useState<Submission | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [branches, setBranches] = useState<GithubBranch[]>([]);
  const [commits, setCommits] = useState<GithubCommit[]>([]);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [isLoadingBranches, setIsLoadingBranches] = useState(false);
  const [isLoadingCommits, setIsLoadingCommits] = useState(false);

  const state = useAsyncData<NewSubmissionData | null>(
    async () => (backendUserId ? loadEligibleChallenges(backendUserId) : null),
    [backendUserId],
  );

  const githubRepo = parseGithubRepo(repoUrl);

  const loadBranches = async () => {
    setRepoError(null);
    setBranches([]);
    setCommits([]);
    if (!githubRepo) {
      setRepoError("Enter a valid GitHub repository URL first.");
      return;
    }
    setIsLoadingBranches(true);
    try {
      const res = await fetch(`https://api.github.com/repos/${githubRepo.owner}/${githubRepo.repo}/branches?per_page=100`);
      if (!res.ok) throw new Error(`GitHub API error (${res.status}). Check the repo URL and that it is public.`);
      const data = (await res.json()) as Array<{ name: string; commit: { sha: string } }>;
      const next = data.map((b) => ({ name: b.name, commitSha: b.commit.sha }));
      setBranches(next);
      if (next.length > 0) {
        const preferred = next.find((b) => b.name === branch) ?? next.find((b) => b.name === "main") ?? next[0];
        setBranch(preferred.name);
        setCommitSha(preferred.commitSha);
      }
    } catch (err) {
      setRepoError(err instanceof Error ? err.message : "Could not load branches.");
    } finally {
      setIsLoadingBranches(false);
    }
  };

  const loadCommits = async (selectedBranch: string) => {
    setRepoError(null);
    setCommits([]);
    if (!githubRepo) {
      setRepoError("Enter a valid GitHub repository URL first.");
      return;
    }
    setIsLoadingCommits(true);
    try {
      const res = await fetch(
        `https://api.github.com/repos/${githubRepo.owner}/${githubRepo.repo}/commits?sha=${encodeURIComponent(selectedBranch)}&per_page=20`,
      );
      if (!res.ok) throw new Error(`GitHub API error (${res.status}).`);
      const data = (await res.json()) as Array<{ sha: string; commit: { message: string } }>;
      const next = data.map((c) => ({ sha: c.sha, label: `${c.sha.slice(0, 7)} — ${c.commit.message.split("\n")[0].slice(0, 72)}` }));
      setCommits(next);
      if (next.length > 0) setCommitSha(next[0].sha);
    } catch (err) {
      setRepoError(err instanceof Error ? err.message : "Could not load commits.");
    } finally {
      setIsLoadingCommits(false);
    }
  };

  const validationErrors = {
    challengeId: !challengeId ? "Select a challenge you are validated for." : undefined,
    repoUrl: !repoUrl.trim()
      ? "Repository URL is required."
      : !GITHUB_URL_PATTERN.test(repoUrl.trim())
        ? "Enter a public GitHub URL, e.g. https://github.com/owner/repo."
        : undefined,
    branch: !branch.trim()
      ? "Branch is required."
      : /\s/.test(branch.trim())
        ? "Branch name cannot contain spaces."
        : undefined,
    commitSha: !commitSha.trim()
      ? "Select the exact commit SHA to verify."
      : !COMMIT_SHA_PATTERN.test(commitSha.trim())
        ? "Enter a 7–40 character hexadecimal commit SHA."
        : undefined,
    deadline:
      deadline.trim() && Number.isNaN(Date.parse(deadline.trim()))
        ? "Enter a valid ISO-8601 date-time, e.g. 2026-12-31T23:59:00Z."
        : undefined,
  };

  const fieldStatus = (message?: string) =>
    attempted && message ? { type: "error" as const, message } : undefined;

  const handleCreateDraft = async () => {
    setAttempted(true);
    if (!backendUserId || !challengeId) return;
    if (
      validationErrors.repoUrl ||
      validationErrors.branch ||
      validationErrors.commitSha ||
      validationErrors.deadline
    ) {
      return;
    }
    createAction.clearError();
    submitAction.clearError();
    const succeeded = await createAction.run(async () => {
      const draft = await submissionsApi.create({
        challengeId,
        applicantId: backendUserId,
        repoUrl: repoUrl.trim(),
        branch: branch.trim(),
      });
      setCreated(draft);
    });
    if (succeeded) {
      setIsConfirmOpen(true);
    }
  };

  const handleSubmit = async () => {
    if (!created) return;
    submitAction.clearError();
    let targetId = created.id ?? "";
    const succeeded = await submitAction.run(async () => {
      if (!created.id) {
        throw new Error("The draft has no submission id, so it cannot be submitted.");
      }
      const submitted = await submissionsApi.submit(created.id, {
        commitSha: commitSha.trim(),
        deadline: deadline.trim() || undefined,
      });
      targetId = submitted?.id ?? created.id;
    });
    if (succeeded) {
      showToast({
        body: "Submission submitted",
        uniqueID: `submission-submitted-${targetId}`,
      });
      setIsConfirmOpen(false);
      navigate(`/dev/submissions/${targetId}`);
    } else {
      setIsConfirmOpen(false);
    }
  };

  if (!backendUserId) {
    return (
      <Layout
        height="fill"
        contentWidth={960}
        header={
          <PageHeader
            title="New submission"
            description="Create a submission from a validated challenge registration and freeze its commit."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <Banner
              status="warning"
              title="Profile not linked yet"
              description="Your account is signed in, but no participant profile is linked. Link your profile before creating a submission."
              endContent={
                <Button label="Open profile" variant="secondary" size="sm" href="/profile" />
              }
            />
          </LayoutContent>
        }
      />
    );
  }

  const freezeTarget = commitSha.trim()
    ? `commit ${commitSha.trim()}`
    : "the selected commit";
  const freezeDescription = `Submitting freezes ${freezeTarget} on branch ${
    branch.trim() || "main"
  } of ${repoUrl.trim() || "the repository"}. Verification will run on this exact commit SHA. This action cannot be undone.`;

  return (
    <Layout
      height="fill"
      contentWidth={960}
      header={
        <PageHeader
          title="New submission"
          description="Pick a validated challenge, select the exact GitHub branch and commit, then submit for verification."
          actions={<Button label="Back to workspace" variant="secondary" href="/dev" />}
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6} maxWidth={760}>
            {createAction.error ? <ErrorNotice message={createAction.error} /> : null}
            {submitAction.error ? <ErrorNotice message={submitAction.error} /> : null}

            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No validated registrations"
              emptyDescription="Submitting requires a validated challenge application."
              skeletonRows={5}
              render={(data) => {
                if (!data) return null;
                if (!data.githubUsername) {
                  return (
                    <Banner
                      status="warning"
                      title="GitHub account required"
                      description="Link your GitHub account before submitting. The platform verifies the exact commit from your GitHub repository."
                      endContent={
                        <Button label="Open profile" variant="secondary" size="sm" href="/profile" />
                      }
                    />
                  );
                }
                if (data.eligible.length === 0) {
                  return (
                    <VStack gap={4}>
                      {data.challengesError ? (
                        <Banner
                          status="warning"
                          title="Challenge catalog unavailable"
                          description={data.challengesError}
                        />
                      ) : null}
                      <EmptyState
                        title="No validated registration found"
                        description="A submission can only be created for a challenge where your application is VALIDEE, VERIFIEE or GAGNANTE. Register for a challenge and wait for validation first."
                        actions={
                          <HStack gap={2} wrap="wrap">
                            <Button label="Browse challenges" variant="primary" href="/challenges" />
                            <Button
                              label="View registrations"
                              variant="secondary"
                              href="/dev/registrations"
                            />
                          </HStack>
                        }
                      />
                    </VStack>
                  );
                }

                return (
                  <VStack gap={4}>
                    {data.challengesError ? (
                      <Banner
                        status="warning"
                        title="Challenge catalog unavailable"
                        description={`${data.challengesError} Challenge labels fall back to challenge ids.`}
                      />
                    ) : null}
                    <Banner
                      status="info"
                      title={`GitHub linked: @${data.githubUsername}`}
                      description="Select the repository, branch, and exact commit to verify. Verification runs against the frozen commit SHA."
                    />

                    {created ? (
                      <Banner
                        status="success"
                        title="Draft saved"
                        description="Your submission draft is saved. Review the details, then submit to freeze the commit for verification."
                        endContent={
                          <Button
                            label="Submit and freeze commit"
                            variant="primary"
                            size="sm"
                            onClick={() => setIsConfirmOpen(true)}
                          />
                        }
                      />
                    ) : null}

                    <Card padding={6}>
                      <VStack gap={4}>
                        <SectionHeading
                          title="Submission details"
                          description="Step 1 saves a draft. Step 2 submits it and freezes the exact commit for verification."
                          level={2}
                        />
                        {!created ? (
                          <Text type="supporting" color="secondary">
                            Pick the exact commit now. MS5 verifies this frozen SHA, not the moving branch tip.
                          </Text>
                        ) : null}

                        <Selector
                          label="Challenge"
                          options={data.eligible.map((entry) => ({
                            value: entry.challengeId,
                            label: entry.title,
                          }))}
                          value={challengeId || undefined}
                          onChange={(value) => setChallengeId(value ?? "")}
                          placeholder="Select a validated challenge"
                          description="Only challenges with a validated application are listed."
                          isRequired
                          hasSearch
                          isDisabled={created !== null}
                          status={fieldStatus(validationErrors.challengeId)}
                        />

                        <TextInput
                          label="Repository URL"
                          type="url"
                          value={repoUrl}
                          onChange={(v) => { setRepoUrl(v); setBranches([]); setCommits([]); }}
                          placeholder="https://github.com/owner/repo"
                          description="Public GitHub repository containing your work."
                          isRequired
                          isDisabled={created !== null}
                          status={fieldStatus(validationErrors.repoUrl)}
                        />

                        <HStack gap={3} wrap="wrap">
                          <Button
                            label="Load branches"
                            variant="secondary"
                            size="sm"
                            isLoading={isLoadingBranches}
                            isDisabled={created !== null || !githubRepo}
                            onClick={loadBranches}
                          />
                          <Button
                            label="Load commits"
                            variant="secondary"
                            size="sm"
                            isLoading={isLoadingCommits}
                            isDisabled={created !== null || !githubRepo || !branch.trim()}
                            onClick={() => void loadCommits(branch.trim())}
                          />
                          {githubRepo ? (
                            <Text type="supporting" color="secondary">
                              {githubRepo.owner}/{githubRepo.repo}
                            </Text>
                          ) : null}
                        </HStack>
                        {repoError ? <ErrorNotice message={repoError} /> : null}

                        <Grid columns={{ minWidth: 240 }} gap={4}>
                          {branches.length > 0 ? (
                            <Selector
                              label="Branch"
                              options={branches.map((b) => ({ value: b.name, label: b.name }))}
                              value={branch || undefined}
                              onChange={(value) => {
                                const next = value ?? "";
                                setBranch(next);
                                const match = branches.find((b) => b.name === next);
                                if (match) setCommitSha(match.commitSha);
                                setCommits([]);
                              }}
                              placeholder="Select a branch"
                              description="Branch is for selection; the commit SHA is what gets verified."
                              isRequired
                              isDisabled={created !== null}
                              status={fieldStatus(validationErrors.branch)}
                            />
                          ) : (
                            <TextInput
                              label="Branch"
                              value={branch}
                              onChange={setBranch}
                              placeholder="main"
                              description="Load branches or type one manually."
                              isRequired
                              isDisabled={created !== null}
                              status={fieldStatus(validationErrors.branch)}
                            />
                          )}
                          {commits.length > 0 ? (
                            <Selector
                              label="Commit SHA"
                              options={commits.map((c) => ({ value: c.sha, label: c.label }))}
                              value={commitSha || undefined}
                              onChange={(value) => setCommitSha(value ?? "")}
                              placeholder="Select a commit"
                              description="Exact commit to freeze and verify (required)."
                              isRequired
                              isDisabled={created !== null}
                              status={fieldStatus(validationErrors.commitSha)}
                            />
                          ) : (
                            <TextInput
                              label="Commit SHA"
                              value={commitSha}
                              onChange={setCommitSha}
                              placeholder="e.g. 3f2a9c1..."
                              description="Load commits or paste the exact SHA (required)."
                              isRequired
                              isDisabled={created !== null}
                              status={fieldStatus(validationErrors.commitSha)}
                            />
                          )}
                        </Grid>

                        <TextInput
                          label="Deadline"
                          value={deadline}
                          onChange={setDeadline}
                          placeholder="2026-12-31T23:59:00Z"
                          description="Optional ISO-8601 date-time for the submission deadline."
                          isOptional
                          isDisabled={created !== null}
                          status={fieldStatus(validationErrors.deadline)}
                        />

                        <HStack gap={3} wrap="wrap">
                          <Button
                            label={
                              created ? "Draft already created" : "Create submission draft"
                            }
                            variant="primary"
                            isLoading={createAction.isPending}
                            isDisabled={created !== null}
                            onClick={handleCreateDraft}
                          />
                          <Button
                            label="Cancel"
                            variant="secondary"
                            href="/dev"
                            isDisabled={createAction.isPending || submitAction.isPending}
                          />
                        </HStack>
                      </VStack>
                    </Card>
                  </VStack>
                );
              }}
            />
          </VStack>

          <ConfirmAction
            isOpen={isConfirmOpen && created !== null}
            onOpenChange={setIsConfirmOpen}
            title="Freeze commit and submit?"
            description={freezeDescription}
            actionLabel="Freeze and submit"
            actionVariant="primary"
            isActionLoading={submitAction.isPending}
            onAction={handleSubmit}
          />
        </LayoutContent>
      }
    />
  );
}
