import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Card } from "@astryxdesign/core/Card";
import { Text, Heading } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { useToast } from "@astryxdesign/core/Toast";
import { Divider } from "@astryxdesign/core/Divider";
import { Link } from "@astryxdesign/core/Link";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  challengesApi,
  type AcceptanceCriterion,
  type Challenge,
  type Prize,
} from "../../api-clients/ms1-challenges";
import { participantsApi } from "../../api-clients/ms2-participants";
import { useAuth } from "../../core/auth/auth";
import { useAction, useAsyncData } from "../../app/view-state";
import {
  ConfirmAction,
  DataTable,
  StateView,
  StatusBadge,
  formatCurrency,
  formatDateTime,
} from "../../app/ui";

type ChallengeDetailData = {
  challenge: Challenge;
  criteria: AcceptanceCriterion[];
  prizes: Prize[];
};

const CRITERIA_COLUMNS: TableColumn<AcceptanceCriterion>[] = [
  {
    key: "description",
    header: "Criterion",
    renderCell: (criterion) => criterion.description,
  },
  {
    key: "weight",
    header: "Weight",
    align: "end",
    renderCell: (criterion) => <Text hasTabularNumbers>{String(criterion.weight)}</Text>,
  },
  {
    key: "testCommand",
    header: "Test command",
    renderCell: (criterion) =>
      criterion.testCommand ? <Text type="code">{criterion.testCommand}</Text> : "—",
  },
];

const PRIZE_COLUMNS: TableColumn<Prize>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (prize) => <Text hasTabularNumbers>{prize.rank}</Text>,
  },
  {
    key: "amount",
    header: "Amount",
    align: "end",
    renderCell: (prize) => (
      <Text hasTabularNumbers>{formatCurrency(prize.amount, prize.currency)}</Text>
    ),
  },
];

const TABS = ["overview", "criteria", "prizes"] as const;

function prizeTotal(prizes: Prize[]): string {
  if (prizes.length === 0) return "No prizes announced";
  const currency = prizes[0]?.currency ?? "EUR";
  const total = prizes.reduce((sum, prize) => sum + (prize.amount ?? 0), 0);
  return formatCurrency(total, currency);
}

function OverviewTab({ challenge }: { challenge: Challenge }) {
  return (
    <VStack gap={5}>
      <VStack gap={2}>
        <Heading level={3}>Brief</Heading>
        <Text type="body">{challenge.description}</Text>
      </VStack>
      <MetadataList columns="multi" orientation="vertical" label={{ position: "top" }}>
        <MetadataListItem label="Deadline">
          <Text hasTabularNumbers>{formatDateTime(challenge.deadline)}</Text>
        </MetadataListItem>
        {challenge.publishedAt ? (
          <MetadataListItem label="Published">
            <Text hasTabularNumbers>{formatDateTime(challenge.publishedAt)}</Text>
          </MetadataListItem>
        ) : null}
      </MetadataList>
    </VStack>
  );
}

function CriteriaTab({ criteria }: { criteria: AcceptanceCriterion[] }) {
  if (criteria.length === 0) {
    return (
      <EmptyState
        title="No acceptance criteria published"
        description="The organizer has not published acceptance criteria for this challenge yet."
      />
    );
  }
  return <DataTable data={criteria} columns={CRITERIA_COLUMNS} idKey="id" />;
}

function PrizesTab({ prizes }: { prizes: Prize[] }) {
  if (prizes.length === 0) {
    return (
      <EmptyState
        title="No prizes announced"
        description="No prize tiers have been configured for this challenge."
      />
    );
  }
  return (
    <DataTable
      data={prizes}
      columns={PRIZE_COLUMNS}
      idKey={(prize) => `${prize.rank}-${prize.currency}-${prize.amount}`}
    />
  );
}

function RegistrationPanel({
  challengeId,
  challengeTitle,
  challengeStatus,
}: {
  challengeId: string;
  challengeTitle: string;
  challengeStatus?: string;
}) {
  const { isAuthenticated, user, login } = useAuth();
  const showToast = useToast();
  const [type, setType] = useState<"SOLO" | "EQUIPE">("SOLO");
  const [motivation, setMotivation] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const { isPending, error, run, clearError } = useAction();

  const deposantId =
    user?.backendUserId !== undefined && user?.backendUserId !== null
      ? String(user.backendUserId)
      : undefined;
  const isOpenForRegistration =
    challengeStatus === "PUBLISHED" || challengeStatus === "IN_PROGRESS";

  if (!isOpenForRegistration) {
    return (
      <VStack gap={3}>
        <Heading level={3}>Registration</Heading>
        <Banner
          status="info"
          title="Registration is not open"
          description={
            challengeStatus === "CLOSED"
              ? "This challenge is closed. You can still review the brief and results context."
              : challengeStatus === "CANCELLED"
                ? "This challenge was cancelled."
                : challengeStatus === "JUDGING"
                  ? "This challenge is in judging. New registrations are closed."
                  : "Registration opens when the challenge is published."
          }
        />
      </VStack>
    );
  }

  if (!isAuthenticated) {
    return (
      <VStack gap={3}>
        <Heading level={3}>Register for this challenge</Heading>
        <Text type="supporting" color="secondary">
          Sign in to apply, then track your submission from your dashboard.
        </Text>
        <Button label="Sign in to register" variant="primary" onClick={() => login()} />
      </VStack>
    );
  }

  if (!deposantId) {
    return (
      <VStack gap={3}>
        <Heading level={3}>Register for this challenge</Heading>
        <Banner
          status="warning"
          title="Account not ready for registration"
          description="Your account is signed in, but your participant profile is not linked yet. Complete your profile setup before registering."
        />
        <Button label="Go to profile" variant="secondary" href="/profile" />
      </VStack>
    );
  }

  if (hasApplied) {
    return (
      <VStack gap={3}>
        <Heading level={3}>Registration</Heading>
        <Banner
          status="success"
          title="Application submitted"
          description={`Your registration for “${challengeTitle}” was sent. You can track it from your dashboard.`}
        />
        <Button label="Go to my dashboard" variant="secondary" href="/dev" />
      </VStack>
    );
  }

  const handleConfirm = async () => {
    const ok = await run(() =>
      participantsApi.apply(challengeId, {
        type,
        deposantId,
        motivation: motivation.trim(),
      }),
    );
    if (ok) {
      setIsConfirmOpen(false);
      setHasApplied(true);
      showToast({ body: `Registered for ${challengeTitle}.` });
    }
  };

  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={3}>Register for this challenge</Heading>
        <Text type="supporting" color="secondary">
          Apply as a solo developer or as a team. You can submit your solution after registration.
        </Text>
      </VStack>
      <Selector
        label="Participation type"
        value={type}
        onChange={(value) => {
          if (value === "SOLO" || value === "EQUIPE") {
            setType(value);
          }
        }}
        options={[
          { value: "SOLO", label: "Solo" },
          { value: "EQUIPE", label: "Team" },
        ]}
      />
      <TextArea
        label="Motivation"
        value={motivation}
        onChange={setMotivation}
        description="A short note helps organizers understand your fit."
        placeholder="Why do you want to take on this challenge?"
        rows={4}
        isRequired
      />
      {error ? <Banner status="error" title="Registration failed" description={error} /> : null}
      <Button
        label="Register"
        variant="primary"
        isDisabled={motivation.trim().length === 0}
        onClick={() => {
          clearError();
          setIsConfirmOpen(true);
        }}
      />
      <ConfirmAction
        isOpen={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="Confirm registration"
        description={`Register for “${challengeTitle}” as ${type === "SOLO" ? "a solo participant" : "a team"}.`}
        actionLabel="Register"
        actionVariant="primary"
        isActionLoading={isPending}
        onAction={handleConfirm}
      />
    </VStack>
  );
}

export function ChallengeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get("tab");
  const tab = (TABS as readonly string[]).includes(tabParam ?? "")
    ? (tabParam as (typeof TABS)[number])
    : "overview";

  const setTab = (value: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === "overview") next.delete("tab");
        else next.set("tab", value);
        return next;
      },
      { replace: true },
    );
  };

  const state = useAsyncData<ChallengeDetailData>(async () => {
    if (!id) {
      throw new Error("No challenge id was provided.");
    }
    const [challenge, criteria, prizes] = await Promise.all([
      challengesApi.get(id),
      challengesApi.criteria(id),
      challengesApi.prizes(id),
    ]);
    return { challenge, criteria, prizes };
  }, [id]);

  return (
    <Layout
      height="fill"
      contentWidth={1200}
      content={
        <LayoutContent role="main" padding={6}>
          <StateView
            state={state}
            onRetry={state.reload}
            skeletonRows={6}
            render={({ challenge, criteria, prizes }) => {
              const canRegister =
                challenge.status === "PUBLISHED" || challenge.status === "IN_PROGRESS";

              return (
                <VStack gap={6}>
                  <VStack gap={3}>
                    <Link href="/challenges" type="supporting" color="secondary">
                      Back to challenges
                    </Link>
                    <HStack gap={3} vAlign="start" hAlign="between" wrap="wrap">
                      <VStack gap={2} maxWidth={760}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <StatusBadge status={challenge.status} />
                          <Text type="supporting" color="secondary" hasTabularNumbers>
                            {`Deadline ${formatDateTime(challenge.deadline)}`}
                          </Text>
                          <Text type="supporting" color="secondary" hasTabularNumbers>
                            {`Prize pool ${prizeTotal(prizes)}`}
                          </Text>
                        </HStack>
                        <Heading level={1} textWrap="balance">
                          {challenge.title}
                        </Heading>
                        <Text type="body" color="secondary" maxLines={3}>
                          {challenge.description}
                        </Text>
                      </VStack>
                    </HStack>
                    {challenge.tags && challenge.tags.length > 0 ? (
                      <HStack gap={1} wrap="wrap">
                        {challenge.tags.map((tag) => (
                          <Badge key={tag} label={tag} variant="neutral" />
                        ))}
                      </HStack>
                    ) : null}
                  </VStack>

                  <Grid columns={{ minWidth: 320, max: 2, repeat: "fit" }} gap={6} align="start">
                    <VStack gap={4}>
                      <VStack gap={1}>
                        <Heading level={2}>Challenge details</Heading>
                        <Text type="supporting" color="secondary">
                          Review the brief, acceptance criteria, and prize breakdown before registering.
                        </Text>
                      </VStack>
                      <TabList value={tab} onChange={setTab} hasDivider>
                        <Tab value="overview" label="Overview" />
                        <Tab value="criteria" label={`Criteria (${criteria.length})`} />
                        <Tab value="prizes" label={`Prizes (${prizes.length})`} />
                      </TabList>
                      {tab === "overview" ? <OverviewTab challenge={challenge} /> : null}
                      {tab === "criteria" ? <CriteriaTab criteria={criteria} /> : null}
                      {tab === "prizes" ? <PrizesTab prizes={prizes} /> : null}
                    </VStack>

                    <VStack gap={4}>
                      <Card padding={5}>
                        <VStack gap={4}>
                          <VStack gap={1}>
                            <Heading level={3}>Challenge summary</Heading>
                            <Text type="supporting" color="secondary">
                              Key facts for deciding whether to apply.
                            </Text>
                          </VStack>
                          <MetadataList columns="single" orientation="vertical" label={{ position: "top" }}>
                            <MetadataListItem label="Status">
                              <StatusBadge status={challenge.status} />
                            </MetadataListItem>
                            <MetadataListItem label="Prize pool">
                              <Text hasTabularNumbers>{prizeTotal(prizes)}</Text>
                            </MetadataListItem>
                            <MetadataListItem label="Deadline">
                              <Text hasTabularNumbers>{formatDateTime(challenge.deadline)}</Text>
                            </MetadataListItem>
                            <MetadataListItem label="Acceptance criteria">
                              <Text hasTabularNumbers>{String(criteria.length)}</Text>
                            </MetadataListItem>
                            <MetadataListItem label="Verification">
                              Sandbox checks and expert scoring
                            </MetadataListItem>
                          </MetadataList>
                          {!canRegister ? (
                            <Text type="supporting" color="secondary">
                              This challenge is not accepting new registrations right now.
                            </Text>
                          ) : null}
                        </VStack>
                      </Card>
                      <Card padding={5}>
                        <RegistrationPanel
                          challengeId={challenge.id ?? id ?? ""}
                          challengeTitle={challenge.title}
                          challengeStatus={challenge.status}
                        />
                      </Card>
                    </VStack>
                  </Grid>
                </VStack>
              );
            }}
          />
        </LayoutContent>
      }
    />
  );
}
