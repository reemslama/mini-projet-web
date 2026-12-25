import { useState } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack } from "@astryxdesign/core/Stack";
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
            description="Your challenge applications and their status."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <Banner
              status="warning"
              title="Identity not linked to MS2"
              description="Your signed-in account is not linked to an MS2 participant record, so your registrations cannot be loaded. Open your profile to check the link."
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
    ? state.data?.challengeTitles[pending.challengeId] ?? pending.challengeId
    : null;
  const pendingDescription = pending
    ? `This will withdraw your ${pending.type === "EQUIPE" ? "team" : "solo"} application${
        pendingTitle ? ` for ${pendingTitle}` : ""
      }. This action cannot be undone.`
    : "";

  return (
    <Layout
      height="fill"
      contentWidth={1200}
      header={
        <PageHeader
          title="Registrations"
          description="Your challenge applications and their status."
          actions={
            <Button label="Browse challenges" variant="secondary" href="/challenges" />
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
                  {
                    key: "actions",
                    header: "Actions",
                    renderCell: (application) => (
                      <Button
                        label="Withdraw"
                        variant="secondary"
                        size="sm"
                        isDisabled={!application.id || action.isPending}
                        onClick={() => {
                          action.clearError();
                          setPending(application);
                        }}
                      />
                    ),
                  },
                ];

                return (
                  <VStack gap={4}>
                    {data.challengesError ? (
                      <Banner
                        status="warning"
                        title="Challenge catalog unavailable"
                        description={`${data.challengesError} Challenge titles fall back to challenge ids.`}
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
