import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import type { TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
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
  return match?.title?.trim() || challengeId;
}

function timestampOf(value?: string | null): number {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

const APPLICATION_BADGE_LABELS: Record<NonNullable<Candidature["statut"]>, string> = {
  EN_ATTENTE: "PENDING",
  VALIDEE: "ACCEPTED",
  REJETEE: "REJECTED",
  VERIFIEE: "VERIFIED",
  GAGNANTE: "WINNER",
};

function applicationBadgeStatus(
  statut?: Candidature["statut"],
): string | undefined {
  if (!statut) return undefined;
  return APPLICATION_BADGE_LABELS[statut] ?? statut;
}

export function CompanyDashboardPage() {
  const showToast = useToast();
  const action = useAction();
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
          description="Challenges, applications, and evaluations across your workspace."
          actions={
            <HStack gap={2} wrap="wrap">
              <Button label="Monitoring" variant="secondary" href="/company/monitoring" />
              <Button
                label="New challenge"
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

            <StateView
              state={state}
              onRetry={state.reload}
              skeletonRows={6}
              render={(data) => {
                const publishedCount = data.challenges.filter(
                  (challenge) => challenge.status === "PUBLISHED",
                ).length;
                const stats = [
                  { label: "Challenges", value: data.totalChallenges },
                  { label: "Published", value: publishedCount },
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
                        <Text type="supporting" color="secondary">
                          {challenge.enterpriseId
                            ? `Enterprise id: ${challenge.enterpriseId}`
                            : "No enterprise id provided"}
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
                    key: "tags",
                    header: "Tags",
                    renderCell: (challenge) =>
                      challenge.tags && challenge.tags.length > 0
                        ? challenge.tags.join(", ")
                        : "—",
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
                          {application.deposantNomComplet ??
                            application.deposantId ??
                            "—"}
                        </Text>
                        <Text type="supporting" color="secondary">
                          {application.type === "EQUIPE"
                            ? application.equipeNom
                              ? `Team · ${application.equipeNom}`
                              : "Team"
                            : application.type ?? "—"}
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
                      <Text maxLines={2}>{application.motivation ?? "—"}</Text>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    renderCell: (application) => (
                      <StatusBadge status={applicationBadgeStatus(application.statut)} />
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
                          Decided
                        </Text>
                      ),
                  },
                ];

                return (
                  <VStack gap={8}>
                    <VStack gap={4}>
                      <SectionHeading
                        title="At a glance"
                        description="Live counts from challenges, participants, and evaluation services."
                      />
                      <Grid
                        columns={{ minWidth: 180, repeat: "fit", max: 4 }}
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
                        description="Challenges in this workspace, with their publishing status and deadlines."
                        actions={
                          <Button
                            label="New challenge"
                            variant="secondary"
                            size="sm"
                            href="/company/challenges/new"
                          />
                        }
                      />
                      <DataTable
                        data={data.challenges}
                        columns={challengeColumns}
                        idKey={(challenge) =>
                          challenge.id ?? challenge.title ?? "challenge"
                        }
                        emptyTitle="No challenges yet"
                      />
                    </VStack>

                    <VStack gap={4}>
                      <SectionHeading
                        title="Recent applications"
                        description="Newest applications for this workspace's challenges. Accept or reject pending ones."
                        actions={
                          <Button
                            label="Open monitoring"
                            variant="secondary"
                            size="sm"
                            href="/company/monitoring"
                          />
                        }
                      />
                      <DataTable
                        data={recentApplications}
                        columns={applicationColumns}
                        idKey={(application) =>
                          application.id ??
                          `${application.deposantId ?? "application"}-${
                            application.challengeId ?? ""
                          }`
                        }
                        emptyTitle="No applications for these challenges yet"
                      />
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
