import { useState } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useToast } from "@astryxdesign/core/Toast";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  ConfirmAction,
  DataTable,
  ErrorNotice,
  PageHeader,
  StateView,
  StatusBadge,
  formatDate,
} from "../../app/ui";
import { useAction, useAsyncData } from "../../app/view-state";
import { useAuth } from "../../core/auth/auth";
import { challengesApi } from "../../api-clients/ms1-challenges";
import { participantsApi } from "../../api-clients/ms2-participants";
import type { Candidature } from "../../api-clients/ms2-participants";

type RegistrationsData = {
  applications: Candidature[];
  challengeTitles: Record<string, string>;
  challengesError: string | null;
};

function errorMessage(err: unknown, fallback: string): string {
  return typeof err === "object" && err !== null && "message" in err
    ? String((err as { message: unknown }).message)
    : fallback;
}

function applicationTypeLabel(type?: string | null): string {
  if (type === "EQUIPE") return "Team";
  if (type === "SOLO") return "Solo";
  return type ?? "—";
}

const WITHDRAWABLE_STATUSES = new Set(["EN_ATTENTE", "VALIDEE", "VERIFIEE"]);
const SUBMITTABLE_STATUSES = new Set(["VALIDEE", "VERIFIEE", "GAGNANTE"]);

async function loadRegistrations(backendUserId: string): Promise<RegistrationsData> {
  const [applicationsResult, challengesResult] = await Promise.allSettled([
    participantsApi.listApplications({ deposantId: backendUserId }),
    challengesApi.list({ size: 100 }),
  ]);

  if (applicationsResult.status === "rejected") {
    throw applicationsResult.reason;
  }

  const challengeTitles: Record<string, string> = {};
  let challengesError: string | null = null;
  if (challengesResult.status === "fulfilled") {
    for (const challenge of challengesResult.value.content) {
      if (challenge.id) challengeTitles[challenge.id] = challenge.title;
    }
  } else {
    challengesError = errorMessage(challengesResult.reason, "Challenge catalog unavailable.");
  }

  return {
    applications: applicationsResult.value,
    challengeTitles,
    challengesError,
  };
}

export function RegistrationsPage() {
  const { user } = useAuth();
  const backendUserId =
    user?.backendUserId !== undefined && user?.backendUserId !== null
      ? String(user.backendUserId)
      : null;

  const showToast = useToast();
  const action = useAction();
  const [pending, setPending] = useState<Candidature | null>(null);

  const state = useAsyncData<RegistrationsData | null>(
    async () => (backendUserId ? loadRegistrations(backendUserId) : null),
    [backendUserId],
  );

  const handleWithdraw = async () => {
    const application = pending;
    const succeeded = await action.run(async () => {
      if (!application?.id) {
        throw new Error("This application has no id and cannot be withdrawn.");
      }
      await participantsApi.deleteApplication(application.id);
    });
    if (succeeded) {
      showToast({ body: "Application withdrawn", uniqueID: "withdraw-application" });
      setPending(null);
      state.reload();
    } else {
      setPending(null);
    }
  };

  if (!backendUserId) {
    return (
      <Layout
        height="fill"
        contentWidth={1200}
        header={
          <PageHeader
            title="Registrations"
            description="Track your challenge applications and their status."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <Banner
              status="warning"
              title="Profile not linked yet"
              description="Your account is signed in, but no participant profile is linked. Link your profile to load your registrations."
              endContent={
                <Button label="Open profile" variant="secondary" size="sm" href="/profile" />
              }
            />
          </LayoutContent>
        }
      />
    );
  }

  const pendingTitle = pending?.challengeId
    ? state.data?.challengeTitles[pending.challengeId] ?? "this challenge"
    : null;
  const pendingDescription = pending
    ? `This will withdraw your ${applicationTypeLabel(pending.type).toLowerCase()} application${
        pendingTitle ? ` for ${pendingTitle}` : ""
      }. You can register again later if the challenge is still open.`
    : "";

  return (
    <Layout
      height="fill"
      contentWidth={1200}
      header={
        <PageHeader
          title="Registrations"
          description="Track your challenge applications and what to do next."
          actions={
            <HStack gap={2} wrap="wrap">
              <Button label="Browse challenges" variant="secondary" href="/challenges" />
              <Button label="New submission" variant="primary" href="/dev/submissions/new" />
            </HStack>
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={4}>
            {action.error ? <ErrorNotice message={action.error} /> : null}
            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No applications yet"
              emptyDescription="Register for a challenge to see your applications here."
              skeletonRows={5}
              render={(data) => {
                if (!data) return null;
                if (data.applications.length === 0) {
                  return (
                    <EmptyState
                      title="No applications yet"
                      description="You have not registered for a challenge with this account."
                      actions={
                        <Button label="Browse challenges" variant="primary" href="/challenges" />
                      }
                    />
                  );
                }

                const applications = [...data.applications].sort((a, b) => {
                  const aTime = a.dateCandidature ? Date.parse(a.dateCandidature) : 0;
                  const bTime = b.dateCandidature ? Date.parse(b.dateCandidature) : 0;
                  return bTime - aTime;
                });

                const columns: TableColumn<Candidature>[] = [
                  {
                    key: "challenge",
                    header: "Challenge",
                    renderCell: (application) => {
                      if (!application.challengeId) {
                        return (
                          <Text type="body" color="secondary">
                            —
                          </Text>
                        );
                      }
                      const title =
                        data.challengeTitles[application.challengeId] ?? application.challengeId;
                      return (
                        <Link href={`/challenges/${application.challengeId}`}>{title}</Link>
                      );
                    },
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
                  {
                    key: "actions",
                    header: "Actions",
                    renderCell: (application) => {
                      const canWithdraw =
                        Boolean(application.id) &&
                        (application.statut ? WITHDRAWABLE_STATUSES.has(application.statut) : true);
                      return (
                        <Button
                          label="Withdraw"
                          variant="secondary"
                          size="sm"
                          isDisabled={!canWithdraw || action.isPending}
                          onClick={() => {
                            action.clearError();
                            setPending(application);
                          }}
                        />
                      );
                    },
                  },
                ];

                const hasSubmittable = applications.some(
                  (application) => Boolean(application.statut) && SUBMITTABLE_STATUSES.has(application.statut as string),
                );

                return (
                  <VStack gap={4}>
                    {data.challengesError ? (
                      <Banner
                        status="warning"
                        title="Challenge names unavailable"
                        description="Some challenge names could not be loaded. Your applications are still shown below."
                      />
                    ) : null}
                    {hasSubmittable ? (
                      <Banner
                        status="info"
                        title="You can submit your work"
                        description="At least one application is validated. Create a submission when your solution is ready."
                        endContent={<Button label="New submission" variant="secondary" size="sm" href="/dev/submissions/new" />}
                      />
                    ) : null}
                    <DataTable
                      data={applications}
                      columns={columns}
                      idKey={(application) =>
                        application.id ??
                        `${application.challengeId ?? "application"}-${application.dateCandidature ?? ""}`
                      }
                      emptyTitle="No applications yet"
                    />
                  </VStack>
                );
              }}
            />
          </VStack>

          <ConfirmAction
            isOpen={pending !== null}
            onOpenChange={(isOpen) => {
              if (!isOpen) setPending(null);
            }}
            title="Withdraw this application?"
            description={pendingDescription}
            actionLabel="Withdraw application"
            actionVariant="destructive"
            isActionLoading={action.isPending}
            onAction={handleWithdraw}
          />
        </LayoutContent>
      }
    />
  );
}
