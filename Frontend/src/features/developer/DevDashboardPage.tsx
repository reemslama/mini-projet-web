import { useMemo } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { EmptyState } from "@astryxdesign/core/EmptyState";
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
        ? challengeTitles[application.challengeId] ?? application.challengeId
        : "an unknown challenge";
      items.push({
        id: `application-${application.id ?? `${application.challengeId ?? "app"}-${index}`}`,
        label: `Registered for ${challengeLabel}`,
        description: `Application status: ${application.statut ?? "unknown"}${application.type ? ` · ${application.type}` : ""}`,
        at: application.dateCandidature ?? application.dateMiseAJour ?? null,
      });
    });

    data.submissions.forEach((submission, index) => {
      items.push({
        id: `submission-${submission.id ?? `${submission.repoUrl}-${index}`}`,
        label: `Submission ${submission.status ?? "DRAFT"} — ${submission.repoUrl}`,
        description: `Branch ${submission.branch}${submission.commitSha ? ` · commit ${submission.commitSha.slice(0, 7)}` : ""}`,
        at: submission.submittedAt ?? null,
      });
    });

    if (data.profile?.updatedAt) {
      items.push({
        id: "reputation-updated",
        label: "Reputation profile updated",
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
        contentWidth={1440}
        header={
          <PageHeader
            title="Developer overview"
            description="Your Arène developer workspace."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <Banner
              status="warning"
              title="Identity not linked to MS2"
              description="Your signed-in account is not linked to an MS2 participant record, so registrations, submissions and reputation cannot be loaded. Open your profile to check the link."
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
    return challengeTitles[challengeId] ?? challengeId;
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
          {application.type ?? "—"}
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

  const submissionsSupporting = (() => {
    if (data?.submissionsError) return "Submissions unavailable";
    if (!data?.submissionsChallengeId) {
      return "No challenge linked from your applications yet";
    }
    const count = data.submissions.length;
    return `Your submissions for ${challengeLabel(data.submissionsChallengeId)}${count === 0 ? " — none yet" : ""}`;
  })();

  return (
    <Layout
      height="fill"
      contentWidth={1440}
      header={
        <PageHeader
          title="Developer overview"
          description="Registrations, submissions and reputation from your Arène participant account."
          actions={
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Button label="Registrations" variant="secondary" href="/dev/registrations" />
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
            emptyTitle="No developer data yet"
            emptyDescription="Register for a challenge to populate your overview."
            skeletonRows={6}
            render={(dashboard) => {
              if (!dashboard) return null;
              return (
                <VStack gap={6}>
                  {dashboard.challengesError ? (
                    <Banner
                      status="warning"
                      title="Challenge catalog unavailable"
                      description={`${dashboard.challengesError} Challenge titles fall back to challenge ids.`}
                    />
                  ) : null}
                  {dashboard.profileError ? (
                    <Banner
                      status="warning"
                      title="Reputation profile unavailable"
                      description={dashboard.profileError}
                    />
                  ) : null}
                  {dashboard.submissionsError ? (
                    <Banner
                      status="warning"
                      title="Submissions unavailable"
                      description={dashboard.submissionsError}
                    />
                  ) : null}

                  <VStack gap={4}>
                    <SectionHeading
                      title="Scorecard"
                      description="Headline numbers for your participant account."
                    />
                    <Grid columns={{ minWidth: 220, repeat: "fit", max: 3 }} gap={3}>
                      <Card padding={4}>
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            Applications
                          </Text>
                          <Heading level={3}>{dashboard.applications.length}</Heading>
                          <Text type="supporting" color="secondary">
                            Registered challenges
                          </Text>
                        </VStack>
                      </Card>
                      <Card padding={4}>
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            Submissions
                          </Text>
                          <Heading level={3}>
                            {dashboard.submissionsError || !dashboard.submissionsChallengeId
                              ? "—"
                              : dashboard.submissions.length}
                          </Heading>
                          <Text type="supporting" color="secondary">
                            {submissionsSupporting}
                          </Text>
                        </VStack>
                      </Card>
                      <Card padding={4}>
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            Reputation score
                          </Text>
                          <Heading level={3}>
                            {dashboard.profile?.score !== undefined &&
                            dashboard.profile?.score !== null
                              ? dashboard.profile.score
                              : "—"}
                          </Heading>
                          <Text type="supporting" color="secondary">
                            {dashboard.profile
                              ? `${dashboard.profile.challengesWon ?? 0} challenges won · ${dashboard.profile.submissionsPassed ?? 0} submissions passed`
                              : "Reputation profile unavailable"}
                          </Text>
                        </VStack>
                      </Card>
                    </Grid>
                  </VStack>

                  <VStack gap={4}>
                    <SectionHeading
                      title="Recent registrations"
                      description="Your latest challenge applications."
                      actions={
                        <Link href="/dev/registrations">View all registrations</Link>
                      }
                    />
                    <DataTable
                      data={recentApplications}
                      columns={applicationColumns}
                      idKey={(application) =>
                        application.id ??
                        `${application.challengeId ?? "application"}-${application.dateCandidature ?? ""}`
                      }
                      emptyTitle="No applications yet"
                    />
                  </VStack>

                  <VStack gap={4}>
                    <SectionHeading
                      title="Recent activity"
                      description="Built from your real registrations, submissions and reputation updates."
                    />
                    {recentActivity.length === 0 ? (
                      <EmptyState
                        title="No recent activity"
                        description="Your registrations, submissions and reputation updates will appear here."
                        isCompact
                      />
                    ) : (
                      <List hasDividers>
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
