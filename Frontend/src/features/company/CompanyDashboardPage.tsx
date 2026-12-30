import { useState } from "react";
import { Banner } from "../../app/ui";
import { Button } from "../../app/ui";
import { Card } from "../../app/ui";
import { EmptyState } from "../../app/ui";
import { Grid } from "../../app/ui";
import { Heading } from "../../app/ui";
import { Link } from "../../app/ui";
import { Layout, LayoutContent } from "../../app/ui";
import { HStack, VStack } from "../../app/ui";
import type { TableColumn } from "../../app/ui";
import { Text } from "../../app/ui";
import { useToast } from "../../app/ui";
import {
  challengesApi,
  type Challenge,
  type ChallengeListParams,
  type ChallengePage,
} from "../../api-clients/ms1-challenges";
import {
  participantsApi,
  type ApplicationFilters,
  type Candidature,
} from "../../api-clients/ms2-participants";
import { evaluationApi, type Evaluation } from "../../api-clients/ms4-evaluation";
import { submissionsApi } from "../../api-clients/ms3-submissions";
import {
  ConfirmAction,
  DataTable,
  PageHeader,
  SectionHeading,
  StateView,
  StatusBadge,
  formatDate,
} from "../../app/ui";
import { useAction, useAsyncData } from "../../app/view-state";

type SignalOption = { signal?: AbortSignal };

// The generated clients do not thread RequestOptions yet; keep signal support
// explicit so in-flight reads abort when the view unmounts or reloads.
const listChallenges = challengesApi.list as (
  params?: ChallengeListParams,
  options?: SignalOption,
) => Promise<ChallengePage>;
const listApplications = participantsApi.listApplications as (
  filters?: ApplicationFilters,
  options?: SignalOption,
) => Promise<Candidature[]>;
const listEvaluations = evaluationApi.listEvaluations as (
  options?: SignalOption,
) => Promise<Evaluation[]>;

type DecisionStatus = "VALIDEE" | "REJETEE";

type DashboardData = {
  challenges: Challenge[];
  totalChallenges: number;
  applications: Candidature[];
  evaluations: Evaluation[];
};

function challengeTitleFor(challenges: Challenge[], challengeId?: string): string {
  if (!challengeId) return "—";
  const match = challenges.find((challenge) => challenge.id === challengeId);
  return match?.title?.trim() || "Untitled challenge";
}

function timestampOf(value?: string | null): number {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function applicationTypeLabel(application: Candidature): string {
  if (application.type === "EQUIPE") {
    return application.equipeNom ? `Team · ${application.equipeNom}` : "Team";
  }
  if (application.type === "SOLO") return "Solo";
  return "—";
}

export function CompanyDashboardPage() {
  const showToast = useToast();
  const action = useAction();
  const statusAction = useAction();
  const [pendingDecision, setPendingDecision] = useState<{
    application: Candidature;
    statut: DecisionStatus;
  } | null>(null);

  const state = useAsyncData<DashboardData>(
    async (signal) => {
      const [challengePage, applications, evaluations] = await Promise.all([
        listChallenges({ size: 50 }, { signal }),
        listApplications({}, { signal }),
        listEvaluations({ signal }),
      ]);

      const challengeIds = new Set(
        challengePage.content
          .map((challenge) => challenge.id)
          .filter((id): id is string => typeof id === "string"),
      );
      // MS2 has no company filter, so only keep applications that belong to a
      // challenge returned for this company's workspace.
      const scopedApplications = applications.filter(
        (application) =>
          typeof application.challengeId === "string" &&
          challengeIds.has(application.challengeId),
      );

      return {
        challenges: challengePage.content,
        totalChallenges: challengePage.totalElements,
        applications: scopedApplications,
        evaluations,
      };
    },
    [],
  );

  const openDecision = (application: Candidature, statut: DecisionStatus) => {
    action.clearError();
    setPendingDecision({ application, statut });
  };

  const handleConfirmDecision = async () => {
    if (!pendingDecision) return;
    const { application, statut } = pendingDecision;
    const applicationId = application.id;
    if (!applicationId) {
      setPendingDecision(null);
      return;
    }
    const succeeded = await action.run(() =>
      participantsApi.updateApplication(applicationId, { statut }),
    );
    setPendingDecision(null);
    if (!succeeded) return;
    showToast({
      body:
        statut === "VALIDEE"
          ? `Application from ${application.deposantNomComplet ?? "the applicant"} accepted.`
          : `Application from ${application.deposantNomComplet ?? "the applicant"} rejected.`,
      uniqueID: "company-application-decision",
    });
    state.reload();
  };

  const handleStatusChange = async (challenge: Challenge, status: "JUDGING" | "CLOSED") => {
    if (!challenge.id) return;
    statusAction.clearError();
    const ok = await statusAction.run(async () => {
      await challengesApi.setStatus(challenge.id as string, status);
      if (status === "CLOSED") {
        await submissionsApi.closeForChallenge(challenge.id as string).catch(() => undefined);
      }
    });
    if (!ok) return;
    showToast({
      body: status === "CLOSED" ? "Challenge closed." : "Challenge moved to judging.",
      uniqueID: "company-challenge-status",
    });
    state.reload();
  };

  const isConfirmOpen = pendingDecision !== null;
  const pendingApplicant =
    pendingDecision?.application.deposantNomComplet ??
    pendingDecision?.application.deposantId ??
    "this applicant";
  const pendingIsAccept = pendingDecision?.statut === "VALIDEE";

  return (
    <Layout
      height="fill"
      contentWidth={1440}
      header={
        <PageHeader
          title="Company overview"
          description="Track your challenges, review applications, and follow evaluation progress."
          actions={
            <HStack gap={2} wrap="wrap">
              <Button label="Open monitoring" variant="secondary" href="/company/monitoring" />
              <Button
                label="Create challenge"
                variant="primary"
                href="/company/challenges/new"
              />
            </HStack>
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={8}>
            {action.error ? (
              <Banner
                status="error"
                title="Application update failed"
                description={action.error}
                isDismissable
                onDismiss={action.clearError}
              />
            ) : null}
            {statusAction.error ? (
              <Banner
                status="error"
                title="Challenge status update failed"
                description={statusAction.error}
                isDismissable
                onDismiss={statusAction.clearError}
              />
            ) : null}

            <StateView
              state={state}
              onRetry={state.reload}
              skeletonRows={6}
              render={(data) => {
                const publishedCount = data.challenges.filter(
                  (challenge) => challenge.status === "PUBLISHED",
                ).length;
                const pendingCount = data.applications.filter(
                  (application) => application.statut === "EN_ATTENTE",
                ).length;
                const stats = [
                  { label: "Challenges", value: data.totalChallenges },
                  { label: "Published", value: publishedCount },
                  { label: "Pending decisions", value: pendingCount },
                  { label: "Applications", value: data.applications.length },
                  { label: "Evaluations", value: data.evaluations.length },
                ];
                const recentApplications = [...data.applications]
                  .sort(
                    (left, right) =>
                      timestampOf(right.dateCandidature) -
                      timestampOf(left.dateCandidature),
                  )
                  .slice(0, 8);

                const challengeColumns: TableColumn<Challenge>[] = [
                  {
                    key: "title",
                    header: "Challenge",
                    renderCell: (challenge) => (
                      <VStack gap={1}>
                        {challenge.id ? (
                          <Link href={`/challenges/${challenge.id}`}>
                            {challenge.title || "Untitled challenge"}
                          </Link>
                        ) : (
                          <Text>{challenge.title || "Untitled challenge"}</Text>
                        )}
                        <Text type="supporting" color="secondary" maxLines={1}>
                          {challenge.tags && challenge.tags.length > 0
                            ? challenge.tags.join(", ")
                            : "No tags"}
                        </Text>
                      </VStack>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    renderCell: (challenge) => <StatusBadge status={challenge.status} />,
                  },
                  {
                    key: "deadline",
                    header: "Deadline",
                    renderCell: (challenge) => formatDate(challenge.deadline),
                  },
                  {
                    key: "actions",
                    header: "Actions",
                    renderCell: (challenge) =>
                      challenge.id ? (
                        <HStack gap={3} wrap="wrap">
                          <Link href={`/company/challenges/${challenge.id}/edit`}>
                            Edit
                          </Link>
                          <Link href={`/challenges/${challenge.id}`}>View</Link>
                          <Link
                            href={`/company/monitoring?challengeId=${encodeURIComponent(
                              challenge.id,
                            )}`}
                          >
                            Monitor
                          </Link>
                          {challenge.status === "PUBLISHED" ||
                          challenge.status === "IN_PROGRESS" ? (
                            <Button
                              label="Move to judging"
                              variant="secondary"
                              size="sm"
                              isDisabled={statusAction.isPending}
                              onClick={() =>
                                void handleStatusChange(challenge, "JUDGING")
                              }
                            />
                          ) : null}
                          {challenge.status === "PUBLISHED" ||
                          challenge.status === "IN_PROGRESS" ||
                          challenge.status === "JUDGING" ? (
                            <Button
                              label="Close challenge"
                              variant="secondary"
                              size="sm"
                              isDisabled={statusAction.isPending}
                              onClick={() =>
                                void handleStatusChange(challenge, "CLOSED")
                              }
                            />
                          ) : null}
                        </HStack>
                      ) : (
                        <Text type="supporting" color="secondary">
                          —
                        </Text>
                      ),
                  },
                ];

                const applicationColumns: TableColumn<Candidature>[] = [
                  {
                    key: "applicant",
                    header: "Applicant",
                    renderCell: (application) => (
                      <VStack gap={1}>
                        <Text>
                          {application.deposantNomComplet ?? "Applicant"}
                        </Text>
                        <Text type="supporting" color="secondary">
                          {applicationTypeLabel(application)}
                        </Text>
                      </VStack>
                    ),
                  },
                  {
                    key: "challenge",
                    header: "Challenge",
                    renderCell: (application) =>
                      challengeTitleFor(data.challenges, application.challengeId),
                  },
                  {
                    key: "motivation",
                    header: "Motivation",
                    renderCell: (application) => (
                      <Text maxLines={2} color={application.motivation ? "primary" : "secondary"}>
                        {application.motivation ?? "No motivation provided"}
                      </Text>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    renderCell: (application) => (
                      <StatusBadge status={application.statut} />
                    ),
                  },
                  {
                    key: "applied",
                    header: "Applied",
                    renderCell: (application) =>
                      formatDate(application.dateCandidature),
                  },
                  {
                    key: "actions",
                    header: "Actions",
                    renderCell: (application) =>
                      application.statut === "EN_ATTENTE" ? (
                        <HStack gap={2} wrap="wrap">
                          <Button
                            label="Accept"
                            size="sm"
                            variant="secondary"
                            onClick={() => openDecision(application, "VALIDEE")}
                          />
                          <Button
                            label="Reject"
                            size="sm"
                            variant="destructive"
                            onClick={() => openDecision(application, "REJETEE")}
                          />
                        </HStack>
                      ) : (
                        <Text type="supporting" color="secondary">
                          Decision recorded
                        </Text>
                      ),
                  },
                ];

                return (
                  <VStack gap={8}>
                    {pendingCount > 0 ? (
                      <Banner
                        status="info"
                        title={
                          pendingCount === 1
                            ? "1 application needs a decision"
                            : `${pendingCount} applications need a decision`
                        }
                        description="Review pending applications below or open monitoring for the full challenge view."
                        endContent={
                          <Button
                            label="Review in monitoring"
                            variant="secondary"
                            size="sm"
                            href="/company/monitoring"
                          />
                        }
                      />
                    ) : null}

                    <VStack gap={4}>
                      <SectionHeading
                        title="At a glance"
                        description="Live counts from your challenges, applications, and evaluations."
                      />
                      <Grid
                        columns={{ minWidth: 180, repeat: "fit", max: 5 }}
                        gap={3}
                      >
                        {stats.map((stat) => (
                          <Card key={stat.label} padding={5}>
                            <VStack gap={1}>
                              <Text type="label" color="secondary">
                                {stat.label}
                              </Text>
                              <Heading level={2} accessibilityLevel={3}>
                                {String(stat.value)}
                              </Heading>
                            </VStack>
                          </Card>
                        ))}
                      </Grid>
                    </VStack>

                    <VStack gap={4}>
                      <SectionHeading
                        title="Challenges"
                        description="Your challenges, their status, and where to manage them."
                        actions={
                          <Button
                            label="Create challenge"
                            variant="secondary"
                            size="sm"
                            href="/company/challenges/new"
                          />
                        }
                      />
                      {data.challenges.length > 0 ? (
                        <DataTable
                          data={data.challenges}
                          columns={challengeColumns}
                          idKey={(challenge) =>
                            challenge.id ?? challenge.title ?? "challenge"
                          }
                          emptyTitle="No challenges yet"
                        />
                      ) : (
                        <EmptyState
                          title="No challenges yet"
                          description="Create your first challenge to start receiving applications."
                          actions={<Button label="Create challenge" variant="primary" href="/company/challenges/new" />}
                        />
                      )}
                    </VStack>

                    <VStack gap={4}>
                      <SectionHeading
                        title="Recent applications"
                        description="Newest applications across your challenges. Pending decisions can be handled here."
                        actions={
                          <Button
                            label="Open monitoring"
                            variant="secondary"
                            size="sm"
                            href="/company/monitoring"
                          />
                        }
                      />
                      {recentApplications.length > 0 ? (
                        <DataTable
                          data={recentApplications}
                          columns={applicationColumns}
                          idKey={(application) =>
                            application.id ??
                            `${application.deposantId ?? "application"}-${
                              application.challengeId ?? ""
                            }`
                          }
                          emptyTitle="No applications yet"
                        />
                      ) : (
                        <EmptyState
                          title="No applications yet"
                          description="Applications will appear here when developers register for your challenges."
                          actions={<Button label="Open monitoring" variant="secondary" href="/company/monitoring" />}
                        />
                      )}
                    </VStack>
                  </VStack>
                );
              }}
            />
          </VStack>

          <ConfirmAction
            isOpen={isConfirmOpen}
            title={pendingIsAccept ? "Accept application?" : "Reject application?"}
            description={
              pendingIsAccept
                ? `Accept the application from ${pendingApplicant}?`
                : `Reject the application from ${pendingApplicant}?`
            }
            actionLabel={pendingIsAccept ? "Accept application" : "Reject application"}
            actionVariant={pendingIsAccept ? "primary" : "destructive"}
            isActionLoading={action.isPending}
            onAction={handleConfirmDecision}
            onOpenChange={(isOpen) => {
              if (!isOpen) setPendingDecision(null);
            }}
          />
        </LayoutContent>
      }
    />
  );
}
