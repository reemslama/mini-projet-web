import { useMemo } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Text, Heading } from "@astryxdesign/core/Text";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Divider } from "@astryxdesign/core/Divider";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  DataTable,
  PageHeader,
  SectionHeading,
  StateView,
  StatusBadge,
  formatDate,
  formatDateTime,
} from "../../app/ui";
import { useAsyncData } from "../../app/view-state";
import { useAuth } from "../../core/auth/auth";
import { challengesApi } from "../../api-clients/ms1-challenges";
import type { Challenge } from "../../api-clients/ms1-challenges";
import { participantsApi } from "../../api-clients/ms2-participants";
import type { Candidature } from "../../api-clients/ms2-participants";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import type { Submission } from "../../api-clients/ms3-submissions";
import { reputationApi } from "../../api-clients/ms6-reputation";
import type { ReputationProfile } from "../../api-clients/ms6-reputation";

type DashboardData = {
  applications: Candidature[];
  challenges: Challenge[];
  challengesError: string | null;
  profile: ReputationProfile | null;
  profileError: string | null;
  submissionsChallengeId: string | null;
  submissions: Submission[];
  submissionsError: string | null;
};

type ActivityItem = {
  id: string;
  label: string;
  description: string;
  at: string | null;
};

function errorMessage(err: unknown, fallback: string): string {
  return typeof err === "object" && err !== null && "message" in err
    ? String((err as { message: unknown }).message)
    : fallback;
}

const ACCEPTED_STATUSES = new Set(["VALIDEE", "VERIFIEE", "GAGNANTE"]);

function applicationTypeLabel(type?: string | null): string {
  if (type === "EQUIPE") return "Team";
  if (type === "SOLO") return "Solo";
  return type ?? "Unknown";
}

function applicationStatusLabel(status?: string | null): string {
  const labels: Record<string, string> = {
    EN_ATTENTE: "Pending review",
    VALIDEE: "Validated",
    REFUSEE: "Refused",
    VERIFIEE: "Verified",
    GAGNANTE: "Winner",
    ANNULEE: "Cancelled",
  };
  if (!status) return "Unknown";
  return labels[status] ?? status.replaceAll("_", " ").toLowerCase();
}

function submissionStatusLabel(status?: string | null): string {
  const labels: Record<string, string> = {
    DRAFT: "Draft",
    SUBMITTED: "Submitted",
    QUEUED: "Queued",
    RUNNING: "Running",
    VERIFYING: "Verifying",
    PASSED: "Passed",
    FAIL: "Failed",
    ERROR: "Error",
  };
  if (!status) return "Unknown";
  return labels[status] ?? status.replaceAll("_", " ").toLowerCase();
}

async function loadDashboard(backendUserId: string): Promise<DashboardData> {
  const applications = await participantsApi.listApplications({ deposantId: backendUserId });

  const [challengesResult, profileResult] = await Promise.allSettled([
    challengesApi.list({ size: 20 }),
    reputationApi.profile(backendUserId),
  ]);

  const challenges = challengesResult.status === "fulfilled" ? challengesResult.value.content : [];
  const challengesError =
    challengesResult.status === "rejected"
      ? errorMessage(challengesResult.reason, "Challenge catalog unavailable.")
      : null;

  const profile = profileResult.status === "fulfilled" ? (profileResult.value ?? null) : null;
  const profileError =
    profileResult.status === "rejected"
      ? errorMessage(profileResult.reason, "Reputation profile unavailable.")
      : null;

  // MS3 lists submissions per challenge. Prefer a challenge the developer has
  // an accepted application for, otherwise fall back to the first application.
  const acceptedApplication = applications.find(
    (application) =>
      Boolean(application.challengeId) &&
      Boolean(application.statut) &&
      ACCEPTED_STATUSES.has(application.statut as string),
  );
  const firstApplicationWithChallenge = applications.find((application) =>
    Boolean(application.challengeId),
  );
  const submissionsChallengeId =
    acceptedApplication?.challengeId ?? firstApplicationWithChallenge?.challengeId ?? null;

  let submissions: Submission[] = [];
  let submissionsError: string | null = null;
  if (submissionsChallengeId) {
    try {
      const allSubmissions = await submissionsApi.list(submissionsChallengeId);
      submissions = allSubmissions.filter(
        (submission) => String(submission.applicantId) === backendUserId,
      );
    } catch (err) {
      submissionsError = errorMessage(err, "Submissions unavailable.");
    }
  }

  return {
    applications,
    challenges,
    challengesError,
    profile,
    profileError,
    submissionsChallengeId,
    submissions,
    submissionsError,
  };
}

export function DevDashboardPage() {
  const { user } = useAuth();
  const backendUserId =
    user?.backendUserId !== undefined && user?.backendUserId !== null
      ? String(user.backendUserId)
      : null;

  const state = useAsyncData<DashboardData | null>(
    async () => (backendUserId ? loadDashboard(backendUserId) : null),
    [backendUserId],
  );

  const data = state.data;

  const challengeTitles = useMemo(() => {
    const titles: Record<string, string> = {};
    for (const challenge of data?.challenges ?? []) {
      if (challenge.id) titles[challenge.id] = challenge.title;
    }
    return titles;
  }, [data]);

  const recentApplications = useMemo(() => {
    return [...(data?.applications ?? [])]
      .sort((a, b) => {
        const aTime = a.dateCandidature ? Date.parse(a.dateCandidature) : 0;
        const bTime = b.dateCandidature ? Date.parse(b.dateCandidature) : 0;
        return bTime - aTime;
      })
      .slice(0, 5);
  }, [data]);

  const recentActivity = useMemo<ActivityItem[]>(() => {
    if (!data) return [];
    const items: ActivityItem[] = [];

    data.applications.forEach((application, index) => {
      const challengeLabel = application.challengeId
        ? challengeTitles[application.challengeId] ?? "a challenge"
        : "a challenge";
      const typeLabel = applicationTypeLabel(application.type);
      const statusLabel = applicationStatusLabel(application.statut);
      items.push({
        id: `application-${application.id ?? `${application.challengeId ?? "app"}-${index}`}`,
        label: `Registered for ${challengeLabel}`,
        description: `${typeLabel} application · ${statusLabel}`,
        at: application.dateCandidature ?? application.dateMiseAJour ?? null,
      });
    });

    data.submissions.forEach((submission, index) => {
      const statusLabel = submissionStatusLabel(submission.status);
      const shortCommit = submission.commitSha ? ` · commit ${submission.commitSha.slice(0, 7)}` : "";
      items.push({
        id: `submission-${submission.id ?? `${submission.repoUrl}-${index}`}`,
        label: `Submission ${statusLabel}`,
        description: `${submission.repoUrl} · branch ${submission.branch}${shortCommit}`,
        at: submission.submittedAt ?? null,
      });
    });

    if (data.profile?.updatedAt) {
      items.push({
        id: "reputation-updated",
        label: "Reputation updated",
        description: `Score ${data.profile.score ?? "—"} · ${data.profile.challengesWon ?? 0} challenges won`,
        at: data.profile.updatedAt,
      });
    }

    return items
      .sort((a, b) => (b.at ? Date.parse(b.at) : 0) - (a.at ? Date.parse(a.at) : 0))
      .slice(0, 6);
  }, [data, challengeTitles]);

  if (!backendUserId) {
    return (
      <Layout
        height="fill"
        contentWidth={1200}
        header={
          <PageHeader
            title="Developer workspace"
            description="Track your registrations, submissions, and reputation."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <Banner
              status="warning"
              title="Profile not linked yet"
              description="Your account is signed in, but no participant profile is linked. Link your profile to load registrations, submissions, and reputation."
              endContent={
                <Button label="Open profile" variant="secondary" size="sm" href="/profile" />
              }
            />
          </LayoutContent>
        }
      />
    );
  }

  const challengeLabel = (challengeId?: string | null): string => {
    if (!challengeId) return "—";
    return challengeTitles[challengeId] ?? "Challenge";
  };

  const applicationColumns: TableColumn<Candidature>[] = [
    {
      key: "challenge",
      header: "Challenge",
      renderCell: (application) =>
        application.challengeId ? (
          <Link href={`/challenges/${application.challengeId}`}>
            {challengeLabel(application.challengeId)}
          </Link>
        ) : (
          <Text type="body" color="secondary">
            —
          </Text>
        ),
    },
    {
      key: "type",
      header: "Type",
      renderCell: (application) => (
        <Text type="body" color="secondary">
          {applicationTypeLabel(application.type)}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (application) => <StatusBadge status={application.statut} />,
    },
    {
      key: "date",
      header: "Registered",
      renderCell: (application) => (
        <Text type="supporting" color="secondary">
          {formatDate(application.dateCandidature)}
        </Text>
      ),
    },
  ];

  const submissionColumns: TableColumn<Submission>[] = [
    {
      key: "repo",
      header: "Repository",
      renderCell: (submission) => (
        <Text type="body" maxLines={1}>
          {submission.repoUrl}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      renderCell: (submission) => <StatusBadge status={submission.status} />,
    },
    {
      key: "submittedAt",
      header: "Submitted",
      renderCell: (submission) => (
        <Text type="supporting" color="secondary">
          {formatDateTime(submission.submittedAt)}
        </Text>
      ),
    },
    {
      key: "actions",
      header: "",
      renderCell: (submission) =>
        submission.id ? (
          <Link href={`/dev/submissions/${submission.id}`}>Open</Link>
        ) : (
          <Text type="body" color="secondary">
            —
          </Text>
        ),
    },
  ];

  return (
    <Layout
      height="fill"
      contentWidth={1200}
      header={
        <PageHeader
          title="Developer workspace"
          description="Find a challenge, track your registrations, and submit work when it is ready."
          actions={
            <HStack gap={2} wrap="wrap">
              <Button label="Find challenges" variant="secondary" href="/challenges" />
              <Button label="New submission" variant="primary" href="/dev/submissions/new" />
            </HStack>
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <StateView
            state={state}
            onRetry={state.reload}
            skeletonRows={6}
            emptyTitle="No developer data yet"
            emptyDescription="Register for a challenge to populate your workspace."
            emptyActions={<Button label="Browse challenges" variant="primary" href="/challenges" />}
            render={(dashboard) => {
              if (!dashboard) return null;
              const hasAcceptedApplication = dashboard.applications.some(
                (application) => application.statut && ACCEPTED_STATUSES.has(application.statut),
              );
              return (
                <VStack gap={6}>
                  <Grid columns={{ minWidth: 260, max: 3, repeat: "fit" }} gap={4}>
                    <Card padding={4}>
                      <VStack gap={2}>
                        <Text type="label" color="secondary">
                          Next step
                        </Text>
                        <Heading level={3}>Find a challenge</Heading>
                        <Text type="supporting" color="secondary">
                          Browse open challenges and pick one that matches your skills.
                        </Text>
                        <HStack>
                          <Button label="Browse challenges" variant="secondary" size="sm" href="/challenges" />
                        </HStack>
                      </VStack>
                    </Card>
                    <Card padding={4}>
                      <VStack gap={2}>
                        <Text type="label" color="secondary">
                          Registration
                        </Text>
                        <Heading level={3}>
                          {dashboard.applications.length > 0 ? "Track your applications" : "Register when ready"}
                        </Heading>
                        <Text type="supporting" color="secondary">
                          {dashboard.applications.length > 0
                            ? "Check status updates and withdraw an application if needed."
                            : "Register from a challenge page to enter as a solo developer."}
                        </Text>
                        <HStack>
                          <Button label="View registrations" variant="secondary" size="sm" href="/dev/registrations" />
                        </HStack>
                      </VStack>
                    </Card>
                    <Card padding={4}>
                      <VStack gap={2}>
                        <Text type="label" color="secondary">
                          Submission
                        </Text>
                        <Heading level={3}>
                          {hasAcceptedApplication ? "Submit your solution" : "Submit after validation"}
                        </Heading>
                        <Text type="supporting" color="secondary">
                          {hasAcceptedApplication
                            ? "Create a draft, then freeze the commit you want evaluated."
                            : "You can submit once a registration is validated."}
                        </Text>
                        <HStack>
                          <Button
                            label="New submission"
                            variant={hasAcceptedApplication ? "primary" : "secondary"}
                            size="sm"
                            href="/dev/submissions/new"
                          />
                        </HStack>
                      </VStack>
                    </Card>
                  </Grid>

                  {dashboard.challengesError ? (
                    <Banner
                      status="warning"
                      title="Challenge names unavailable"
                      description="Some challenge names may be missing right now. Your records are still shown below."
                    />
                  ) : null}
                  {dashboard.profileError ? (
                    <Banner
                      status="warning"
                      title="Reputation unavailable"
                      description="We could not load your reputation profile right now."
                    />
                  ) : null}
                  {dashboard.submissionsError ? (
                    <Banner
                      status="warning"
                      title="Submissions unavailable"
                      description="We could not load your submissions for this challenge."
                      endContent={<Button label="Retry" variant="secondary" size="sm" onClick={state.reload} />}
                    />
                  ) : null}

                  <Grid columns={{ minWidth: 200, max: 4, repeat: "fit" }} gap={3}>
                    <Card padding={4}>
                      <VStack gap={1}>
                        <Text type="label" color="secondary">
                          Reputation score
                        </Text>
                        <Heading level={2}>{dashboard.profile?.score ?? "—"}</Heading>
                      </VStack>
                    </Card>
                    <Card padding={4}>
                      <VStack gap={1}>
                        <Text type="label" color="secondary">
                          Challenges won
                        </Text>
                        <Heading level={2}>{dashboard.profile?.challengesWon ?? "—"}</Heading>
                      </VStack>
                    </Card>
                    <Card padding={4}>
                      <VStack gap={1}>
                        <Text type="label" color="secondary">
                          Applications
                        </Text>
                        <Heading level={2}>{dashboard.applications.length}</Heading>
                      </VStack>
                    </Card>
                    <Card padding={4}>
                      <VStack gap={1}>
                        <Text type="label" color="secondary">
                          Submissions shown
                        </Text>
                        <Heading level={2}>{dashboard.submissions.length}</Heading>
                        <Text type="supporting" color="secondary">
                          {dashboard.submissionsChallengeId
                            ? "For your latest registered challenge."
                            : "No registered challenge selected yet."}
                        </Text>
                      </VStack>
                    </Card>
                  </Grid>

                  <Divider />

                  <VStack gap={4}>
                    <SectionHeading
                      title="Recent registrations"
                      description="Your latest challenge applications."
                      actions={<Link href="/dev/registrations">View all registrations</Link>}
                    />
                    {recentApplications.length > 0 ? (
                      <DataTable
                        data={recentApplications}
                        columns={applicationColumns}
                        idKey={(application) =>
                          application.id ??
                          `${application.challengeId ?? "application"}-${application.dateCandidature ?? ""}`
                        }
                        emptyTitle="No applications yet"
                      />
                    ) : (
                      <EmptyState
                        title="No applications yet"
                        description="Register for a challenge to start building your track record."
                        actions={<Button label="Browse challenges" variant="primary" href="/challenges" />}
                      />
                    )}
                  </VStack>

                  <Divider />

                  <VStack gap={4}>
                    <SectionHeading
                      title="Submissions"
                      description={
                        dashboard.submissionsChallengeId
                          ? `Latest submissions for ${challengeLabel(dashboard.submissionsChallengeId)}.`
                          : "Submissions appear after you register for a challenge."
                      }
                      actions={<Button label="New submission" variant="secondary" size="sm" href="/dev/submissions/new" />}
                    />
                    {dashboard.submissionsError ? (
                      <EmptyState
                        title="Could not load submissions"
                        description="Try again to load your submissions."
                        actions={<Button label="Retry" variant="secondary" onClick={state.reload} />}
                      />
                    ) : !dashboard.submissionsChallengeId ? (
                      <EmptyState
                        title="No submissions yet"
                        description="Register for a challenge first. After your application is validated, you can submit your work."
                        actions={<Button label="Browse challenges" variant="primary" href="/challenges" />}
                      />
                    ) : dashboard.submissions.length > 0 ? (
                      <DataTable
                        data={dashboard.submissions}
                        columns={submissionColumns}
                        idKey={(submission) => submission.id ?? `${submission.repoUrl}-${submission.branch}`}
                        emptyTitle="No submissions yet"
                      />
                    ) : (
                      <EmptyState
                        title="No submissions yet"
                        description="Create a submission when your solution is ready."
                        actions={<Button label="Create submission" variant="primary" href="/dev/submissions/new" />}
                      />
                    )}
                  </VStack>

                  <Divider />

                  <VStack gap={4}>
                    <SectionHeading
                      title="Recent activity"
                      description="Your latest registrations, submissions, and reputation updates."
                    />
                    {recentActivity.length > 0 ? (
                      <List>
                        {recentActivity.map((item) => (
                          <ListItem
                            key={item.id}
                            label={item.label}
                            description={item.description}
                            endContent={
                              <Text type="supporting" color="secondary">
                                {formatDateTime(item.at)}
                              </Text>
                            }
                          />
                        ))}
                      </List>
                    ) : (
                      <EmptyState
                        title="No activity yet"
                        description="Your registrations and submissions will appear here."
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
