import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Banner } from "../../app/ui";
import { Button } from "../../app/ui";
import { EmptyState } from "../../app/ui";
import { Link } from "../../app/ui";
import { Layout, LayoutContent } from "../../app/ui";
import { Selector } from "../../app/ui";
import { Grid } from "../../app/ui";
import { NumberInput } from "../../app/ui";
import { TextInput } from "../../app/ui";
import { HStack, StackItem, VStack } from "../../app/ui";
import { Tab, TabList } from "../../app/ui";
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
import {
  submissionsApi,
  type Submission,
  type SubmissionStatus,
} from "../../api-clients/ms3-submissions";
import {
  evaluationApi,
  type Evaluation,
  type Expert,
  type Rubric,
} from "../../api-clients/ms4-evaluation";
import {
  ConfirmAction,
  DataTable,
  LoadingContent,
  PageHeader,
  SectionHeading,
  StateView,
  StatusBadge,
  formatDate,
  formatDateTime,
} from "../../app/ui";
import { useAction, useAsyncData } from "../../app/view-state";

type SignalOption = { signal?: AbortSignal };

// The generated clients do not thread RequestOptions yet; keep signal support
// explicit so in-flight reads abort when the selection or tab changes.
const listChallenges = challengesApi.list as (
  params?: ChallengeListParams,
  options?: SignalOption,
) => Promise<ChallengePage>;
const listApplications = participantsApi.listApplications as (
  filters?: ApplicationFilters,
  options?: SignalOption,
) => Promise<Candidature[]>;
const listSubmissions = submissionsApi.list as (
  challengeId: string,
  status?: SubmissionStatus,
  options?: SignalOption,
) => Promise<Submission[]>;
const listRubrics = evaluationApi.listRubrics as (
  challengeId: string,
  options?: SignalOption,
) => Promise<Rubric[]>;
const listEvaluations = evaluationApi.listEvaluations as (
  options?: SignalOption,
) => Promise<Evaluation[]>;
const listExperts = evaluationApi.listExperts as (
  options?: SignalOption,
) => Promise<Expert[]>;

type MonitoringTab = "applications" | "submissions" | "jury";
type DecisionStatus = "VALIDEE" | "REJETEE";
type ApplicationStatusFilter = NonNullable<Candidature["statut"]>;

type MonitoringData =
  | { tab: "applications"; challengeId: string; applications: Candidature[] }
  | { tab: "submissions"; challengeId: string; submissions: Submission[] }
  | {
      tab: "jury";
      challengeId: string;
      rubrics: Rubric[];
      experts: Expert[];
      evaluations: Evaluation[];
      submissions: Submission[];
    };

const TABS: { value: MonitoringTab; label: string }[] = [
  { value: "applications", label: "Applications" },
  { value: "submissions", label: "Submissions" },
  { value: "jury", label: "Jury" },
];

const EMPTY_COPY: Record<MonitoringTab, string> = {
  applications:
    "Choose a challenge above to review applications and record decisions.",
  submissions:
    "Choose a challenge above to review submissions and their verification status.",
  jury: "Choose a challenge above to review rubrics, experts, and recorded evaluations.",
};

const APPLICATION_STATUS_OPTIONS: { value: ApplicationStatusFilter; label: string }[] = [
  { value: "EN_ATTENTE", label: "Pending" },
  { value: "VALIDEE", label: "Accepted" },
  { value: "REJETEE", label: "Rejected" },
  { value: "VERIFIEE", label: "Verified" },
  { value: "GAGNANTE", label: "Winner" },
];

const SUBMISSION_STATUS_OPTIONS: { value: SubmissionStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "VERIFYING", label: "Verifying" },
  { value: "PASSED", label: "Passed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

function challengeOptions(challenges: Challenge[], selectedId: string | null) {
  const options = challenges
    .filter((challenge): challenge is Challenge & { id: string } =>
      Boolean(challenge.id),
    )
    .map((challenge) => ({
      value: challenge.id,
      label: challenge.title?.trim() || challenge.id,
    }));
  if (selectedId && !options.some((option) => option.value === selectedId)) {
    options.push({ value: selectedId, label: selectedId });
  }
  return options;
}

function expertColumns(evaluations: Evaluation[]): TableColumn<Expert>[] {
  return [
    {
      key: "name",
      header: "Expert",
      renderCell: (expert) => expert.displayName ?? "Unnamed expert",
    },
    {
      key: "domains",
      header: "Domains",
      renderCell: (expert) =>
        expert.domains && expert.domains.length > 0
          ? expert.domains.join(", ")
          : "—",
    },
    {
      key: "evaluations",
      header: "Evaluations recorded",
      renderCell: (expert) => {
        const count = evaluations.filter((evaluation) => {
          const evaluationExpert = evaluation.expert;
          if (!evaluationExpert) return false;
          if (expert.id && evaluationExpert.id) {
            return evaluationExpert.id === expert.id;
          }
          return (
            Boolean(expert.keycloakId) &&
            evaluationExpert.keycloakId === expert.keycloakId
          );
        }).length;
        return String(count);
      },
    },
  ];
}

function evaluationColumns(submissions: Submission[]): TableColumn<Evaluation>[] {
  const submissionById = new Map<string, Submission>();
  for (const submission of submissions) {
    if (submission.id) submissionById.set(submission.id, submission);
  }

  return [
    {
      key: "submission",
      header: "Submission",
      renderCell: (evaluation) => {
        if (!evaluation.submissionId) return "—";
        const submission = submissionById.get(evaluation.submissionId);
        const label =
          submission?.repoUrl ||
          submission?.branch ||
          evaluation.submissionId;
        return (
          <Link href={`/expert/review/${evaluation.submissionId}`}>{label}</Link>
        );
      },
    },
    {
      key: "expert",
      header: "Expert",
      renderCell: (evaluation) =>
        evaluation.expert?.displayName ??
        evaluation.expert?.keycloakId ??
        "—",
    },
    {
      key: "rubric",
      header: "Rubric",
      renderCell: (evaluation) => evaluation.rubric?.name ?? "—",
    },
    {
      key: "score",
      header: "Weighted score",
      renderCell: (evaluation) =>
        evaluation.weightedScore !== undefined
          ? String(evaluation.weightedScore)
          : "—",
    },
    {
      key: "evaluated",
      header: "Evaluated",
      renderCell: (evaluation) => formatDateTime(evaluation.evaluatedAt),
    },
  ];
}

function CreateRubricForm({
  challengeId,
  onCreated,
}: {
  challengeId: string;
  onCreated: () => void;
}) {
  const showToast = useToast();
  const { isPending, error, run, clearError } = useAction();
  const [name, setName] = useState("Grille d'évaluation");
  const [criteria, setCriteria] = useState([
    { label: "Qualité technique", weight: 60, maxScore: 100 },
    { label: "Documentation", weight: 40, maxScore: 100 },
  ]);

  const totalWeight = criteria.reduce((sum, item) => sum + (item.weight || 0), 0);
  const valid =
    name.trim().length > 0 &&
    criteria.length > 0 &&
    criteria.every((item) => item.label.trim() && item.weight > 0 && item.maxScore > 0) &&
    Math.abs(totalWeight - 100) < 0.0001;

  const updateCriterion = (index: number, patch: Partial<(typeof criteria)[number]>) => {
    setCriteria((previous) =>
      previous.map((item, position) =>
        position === index ? { ...item, ...patch } : item,
      ),
    );
  };

  const handleCreate = async () => {
    clearError();
    if (!valid) return;
    const ok = await run(() =>
      evaluationApi.createRubric({
        challengeId,
        name: name.trim(),
        criteria: criteria.map((item) => ({
          label: item.label.trim(),
          weight: item.weight,
          maxScore: item.maxScore,
        })),
      }),
    );
    if (ok) {
      showToast({ body: "Rubric created.", uniqueID: `rubric-${challengeId}` });
      onCreated();
    }
  };

  return (
    <VStack gap={4}>
      <Banner
        status="info"
        title="No rubric for this challenge yet"
        description="Create the weighted rubric (criteria weights must sum to 100) before experts can score submissions."
      />
      {error ? <Banner status="error" title="Could not create rubric" description={error} /> : null}
      <TextInput label="Rubric name" value={name} onChange={setName} isRequired />
      {criteria.map((criterion, index) => (
        <Grid key={index} columns={{ minWidth: 180, repeat: "fit" }} gap={3}>
          <TextInput
            label={`Criterion ${index + 1} label`}
            value={criterion.label}
            onChange={(value) => updateCriterion(index, { label: value })}
            isRequired
          />
          <NumberInput
            label="Weight (%)"
            value={criterion.weight}
            onChange={(value) => updateCriterion(index, { weight: value ?? 0 })}
            min={0}
            step={5}
            isRequired
          />
          <NumberInput
            label="Max score"
            value={criterion.maxScore}
            onChange={(value) => updateCriterion(index, { maxScore: value ?? 0 })}
            min={1}
            isRequired
          />
          {criteria.length > 1 ? (
            <Button
              label="Remove"
              variant="ghost"
              size="sm"
              onClick={() =>
                setCriteria((previous) => previous.filter((_, position) => position !== index))
              }
            />
          ) : null}
        </Grid>
      ))}
      <HStack gap={3} vAlign="center" wrap="wrap">
        <Button
          label="Add criterion"
          variant="secondary"
          size="sm"
          onClick={() =>
            setCriteria((previous) => [
              ...previous,
              { label: "", weight: 0, maxScore: 100 },
            ])
          }
        />
        <Text type="supporting" color={Math.abs(totalWeight - 100) < 0.0001 ? "secondary" : "primary"}>
          Total weight: {totalWeight}% (must equal 100%)
        </Text>
      </HStack>
      <HStack>
        <Button
          label="Create rubric"
          variant="primary"
          isLoading={isPending}
          isDisabled={!valid}
          onClick={() => void handleCreate()}
        />
      </HStack>
    </VStack>
  );
}

export function MonitoringPage() {
  const showToast = useToast();
  const action = useAction();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingDecision, setPendingDecision] = useState<{
    application: Candidature;
    statut: DecisionStatus;
  } | null>(null);

  const selectedChallengeId = searchParams.get("challengeId");
  const tabParam = searchParams.get("tab");
  const activeTab: MonitoringTab =
    tabParam === "submissions" || tabParam === "jury" ? tabParam : "applications";
  const applicationStatusParam = searchParams.get("applicationStatus");
  const submissionStatusParam = searchParams.get("submissionStatus");
  const applicationStatusFilter: ApplicationStatusFilter | null =
    APPLICATION_STATUS_OPTIONS.some((option) => option.value === applicationStatusParam)
      ? (applicationStatusParam as ApplicationStatusFilter)
      : null;
  const submissionStatusFilter: SubmissionStatus | null =
    SUBMISSION_STATUS_OPTIONS.some((option) => option.value === submissionStatusParam)
      ? (submissionStatusParam as SubmissionStatus)
      : null;

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const challengesState = useAsyncData<Challenge[]>(
    async (signal) => {
      const page = await listChallenges({ size: 50 }, { signal });
      return page.content;
    },
    [],
  );

  const state = useAsyncData<MonitoringData>(
    async (signal) => {
      if (activeTab === "applications") {
        const applications = selectedChallengeId
          ? await listApplications(
              {
                challengeId: selectedChallengeId,
                ...(applicationStatusFilter ? { statut: applicationStatusFilter } : {}),
              },
              { signal },
            )
          : [];
        return {
          tab: "applications" as const,
          challengeId: selectedChallengeId ?? "",
          applications,
        };
      }

      if (activeTab === "submissions") {
        const submissions = selectedChallengeId
          ? await listSubmissions(
              selectedChallengeId,
              submissionStatusFilter ?? undefined,
              { signal },
            )
          : [];
        return {
          tab: "submissions" as const,
          challengeId: selectedChallengeId ?? "",
          submissions,
        };
      }

      if (!selectedChallengeId) {
        return {
          tab: "jury" as const,
          challengeId: "",
          rubrics: [],
          experts: [],
          evaluations: [],
          submissions: [],
        };
      }

      const [rubrics, evaluations, experts, submissions] = await Promise.all([
        listRubrics(selectedChallengeId, { signal }),
        listEvaluations({ signal }),
        listExperts({ signal }),
        listSubmissions(selectedChallengeId, undefined, { signal }),
      ]);

      const submissionIds = new Set(
        submissions
          .map((submission) => submission.id)
          .filter((id): id is string => typeof id === "string"),
      );
      const scopedEvaluations = evaluations.filter(
        (evaluation) =>
          typeof evaluation.submissionId === "string" &&
          submissionIds.has(evaluation.submissionId),
      );

      return {
        tab: "jury" as const,
        challengeId: selectedChallengeId,
        rubrics,
        experts,
        evaluations: scopedEvaluations,
        submissions,
      };
    },
    [selectedChallengeId, activeTab, applicationStatusFilter, submissionStatusFilter],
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
      uniqueID: "monitoring-application-decision",
    });
    state.reload();
  };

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
            {application.type === "EQUIPE"
              ? application.equipeNom
                ? `Team · ${application.equipeNom}`
                : "Team"
              : application.type === "SOLO"
                ? "Solo"
                : "—"}
          </Text>
        </VStack>
      ),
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
      renderCell: (application) => <StatusBadge status={application.statut} />,
    },
    {
      key: "applied",
      header: "Applied",
      renderCell: (application) => formatDate(application.dateCandidature),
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

  const submissionColumns: TableColumn<Submission>[] = [
    {
      key: "repository",
      header: "Repository",
      renderCell: (submission) =>
        submission.repoUrl ? (
          <Link href={submission.repoUrl} isExternalLink>
            {submission.repoUrl}
          </Link>
        ) : (
          <Text type="supporting" color="secondary">
            No repository URL
          </Text>
        ),
    },
    {
      key: "branch",
      header: "Branch",
      renderCell: (submission) => submission.branch ?? "—",
    },
    {
      key: "applicant",
      header: "Applicant ID",
      renderCell: (submission) => submission.applicantId ?? "—",
    },
    {
      key: "status",
      header: "Verification",
      renderCell: (submission) => <StatusBadge status={submission.status} />,
    },
    {
      key: "submitted",
      header: "Submitted",
      renderCell: (submission) => formatDateTime(submission.submittedAt),
    },
    {
      key: "actions",
      header: "Actions",
      renderCell: (submission) => {
        if (!submission.id) {
          return (
            <Text type="supporting" color="secondary">
              —
            </Text>
          );
        }
        return (
          <HStack gap={3} wrap="wrap">
            <Link href={`/dev/submissions/${submission.id}`}>View submission</Link>
            <Link href={`/expert/review/${submission.id}`}>Open review</Link>
          </HStack>
        );
      },
    },
  ];

  const rubricColumns: TableColumn<Rubric>[] = [
    {
      key: "name",
      header: "Rubric",
      renderCell: (rubric) => rubric.name ?? "—",
    },
    {
      key: "criteria",
      header: "Criteria",
      renderCell: (rubric) =>
        rubric.criteria && rubric.criteria.length > 0
          ? rubric.criteria
              .map((criterion) => `${criterion.label} (${criterion.weight}%)`)
              .join(" · ")
          : "—",
    },
  ];

  const pendingIsAccept = pendingDecision?.statut === "VALIDEE";
  const pendingApplicant =
    pendingDecision?.application.deposantNomComplet ??
    pendingDecision?.application.deposantId ??
    "this applicant";

  return (
    <Layout
      height="fill"
      contentWidth={1440}
      header={
        <PageHeader
          title="Monitoring"
          description="Review applications, submissions, and jury activity for each challenge."
          actions={
            <Button
              label="Create challenge"
              variant="secondary"
              href="/company/challenges/new"
            />
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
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
              state={challengesState}
              onRetry={challengesState.reload}
              emptyTitle="No challenges yet"
              emptyDescription="Create a challenge before monitoring applications and submissions."
              emptyActions={
                <Button
                  label="Create challenge"
                  variant="primary"
                  href="/company/challenges/new"
                />
              }
              skeletonRows={2}
              render={(challenges) => (
                <Selector
                  label="Challenge"
                  options={challengeOptions(challenges, selectedChallengeId)}
                  value={selectedChallengeId}
                  onChange={(value) => {
                    const next = new URLSearchParams(searchParams);
                    if (value) next.set("challengeId", value);
                    else next.delete("challengeId");
                    setSearchParams(next, { replace: true });
                  }}
                  hasClear
                  placeholder="Select a challenge"
                  description="Choose a challenge to load its monitoring data. The selection stays in the URL."
                />
              )}
            />

            <TabList
              value={activeTab}
              onChange={(value) => updateParam("tab", value)}
              hasDivider
            >
              {TABS.map((tab) => (
                <Tab key={tab.value} value={tab.value} label={tab.label} />
              ))}
            </TabList>

            {!selectedChallengeId ? (
              <EmptyState
                title="Select a challenge"
                description={EMPTY_COPY[activeTab]}
              />
            ) : (
              <StateView
                state={state}
                onRetry={state.reload}
                skeletonRows={5}
                render={(data) => {
                  if (
                    data.tab !== activeTab ||
                    data.challengeId !== selectedChallengeId
                  ) {
                    return <LoadingContent rows={5} />;
                  }

                  if (data.tab === "applications") {
                    return (
                      <VStack gap={4}>
                        <HStack gap={3} wrap="wrap" vAlign="end">
                          <StackItem size="fill">
                            <SectionHeading
                              title="Applications"
                              description={
                                applicationStatusFilter
                                  ? `Showing ${data.applications.length} application${data.applications.length === 1 ? "" : "s"} with the selected status.`
                                  : `Showing ${data.applications.length} application${data.applications.length === 1 ? "" : "s"} for this challenge.`
                              }
                            />
                          </StackItem>
                          <StackItem size="static">
                            <Selector
                              label="Status"
                              options={APPLICATION_STATUS_OPTIONS}
                              value={applicationStatusFilter}
                              onChange={(value) => updateParam("applicationStatus", value)}
                              hasClear
                              placeholder="All statuses"
                            />
                          </StackItem>
                        </HStack>
                        <DataTable
                          data={data.applications}
                          columns={applicationColumns}
                          idKey={(application) =>
                            application.id ??
                            `${application.deposantId ?? "application"}-${
                              application.challengeId ?? ""
                            }`
                          }
                          emptyTitle={
                            applicationStatusFilter
                              ? "No applications match this status"
                              : "No applications for this challenge"
                          }
                        />
                      </VStack>
                    );
                  }

                  if (data.tab === "submissions") {
                    return (
                      <VStack gap={4}>
                        <HStack gap={3} wrap="wrap" vAlign="end">
                          <StackItem size="fill">
                            <SectionHeading
                              title="Submissions"
                              description={
                                submissionStatusFilter
                                  ? `Showing ${data.submissions.length} submission${data.submissions.length === 1 ? "" : "s"} with the selected verification status.`
                                  : `Showing ${data.submissions.length} submission${data.submissions.length === 1 ? "" : "s"} for this challenge.`
                              }
                            />
                          </StackItem>
                          <StackItem size="static">
                            <Selector
                              label="Verification status"
                              options={SUBMISSION_STATUS_OPTIONS}
                              value={submissionStatusFilter}
                              onChange={(value) => updateParam("submissionStatus", value)}
                              hasClear
                              placeholder="All statuses"
                            />
                          </StackItem>
                        </HStack>
                        <DataTable
                          data={data.submissions}
                          columns={submissionColumns}
                          idKey={(submission) =>
                            submission.id ??
                            `${submission.repoUrl ?? submission.branch ?? "submission"}-${
                              submission.applicantId ?? ""
                            }`
                          }
                          emptyTitle={
                            submissionStatusFilter
                              ? "No submissions match this status"
                              : "No submissions for this challenge"
                          }
                        />
                      </VStack>
                    );
                  }

                  return (
                    <VStack gap={8}>
                      <VStack gap={4}>
                        <SectionHeading
                          title="Rubrics"
                          description={`Weighted scoring criteria defined for this challenge (${data.rubrics.length}).`}
                        />
                        {data.rubrics.length === 0 ? (
                          <CreateRubricForm
                            challengeId={selectedChallengeId}
                            onCreated={state.reload}
                          />
                        ) : (
                          <DataTable
                            data={data.rubrics}
                            columns={rubricColumns}
                            idKey={(rubric) =>
                              rubric.id ?? rubric.name ?? "rubric"
                            }
                            emptyTitle="No rubrics for this challenge yet"
                          />
                        )}
                      </VStack>

                      <VStack gap={4}>
                        <SectionHeading
                          title="Jury experts"
                          description={`Experts available for evaluations (${data.experts.length}).`}
                        />
                        <DataTable
                          data={data.experts}
                          columns={expertColumns(data.evaluations)}
                          idKey={(expert) =>
                            expert.id ?? expert.keycloakId ?? expert.displayName ?? "expert"
                          }
                          emptyTitle="No experts registered yet"
                        />
                      </VStack>

                      <VStack gap={4}>
                        <SectionHeading
                          title="Evaluations"
                          description={`Recorded evaluations for submissions in this challenge (${data.evaluations.length}).`}
                        />
                        <DataTable
                          data={data.evaluations}
                          columns={evaluationColumns(data.submissions)}
                          idKey={(evaluation) =>
                            evaluation.id ??
                            `${evaluation.submissionId ?? ""}-${
                              evaluation.expert?.id ?? evaluation.expert?.keycloakId ?? ""
                            }`
                          }
                          emptyTitle="No evaluations recorded for this challenge yet"
                        />
                      </VStack>
                    </VStack>
                  );
                }}
              />
            )}
          </VStack>

          <ConfirmAction
            isOpen={pendingDecision !== null}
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
