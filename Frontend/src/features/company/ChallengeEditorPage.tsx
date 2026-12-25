import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "@astryxdesign/core/Layout";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Step, Stepper } from "@astryxdesign/core/Stepper";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import {
  challengesApi,
  type AcceptanceCriterion,
  type Challenge,
  type ChallengeCreate,
  type Prize,
} from "../../api-clients/ms1-challenges";
import {
  ConfirmAction,
  PageHeader,
  SectionHeading,
  StateView,
  StatusBadge,
  formatCurrency,
  formatDateTime,
} from "../../app/ui";
import { useAction, useAsyncData } from "../../app/view-state";

type SignalOption = { signal?: AbortSignal };

// The generated clients do not thread RequestOptions yet; keep signal support
// explicit so in-flight reads abort when the route changes.
const getChallenge = challengesApi.get as (
  id: string,
  options?: SignalOption,
) => Promise<Challenge>;
const getCriteria = challengesApi.criteria as (
  id: string,
  options?: SignalOption,
) => Promise<AcceptanceCriterion[]>;
const getPrizes = challengesApi.prizes as (
  id: string,
  options?: SignalOption,
) => Promise<Prize[]>;

const STEPS = [
  { label: "Basics" },
  { label: "Criteria" },
  { label: "Prizes" },
  { label: "Review" },
  { label: "Publish" },
] as const;

type EditorInitial = {
  challenge: Challenge | null;
  criteria: AcceptanceCriterion[];
  prizes: Prize[];
};

const EMPTY_INITIAL: EditorInitial = {
  challenge: null,
  criteria: [],
  prizes: [],
};

function parseTags(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

function createCriterionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `criterion-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ChallengeEditorPage() {
  const { id } = useParams<{ id: string }>();
  const state = useAsyncData<EditorInitial>(
    async (signal) => {
      if (!id) return EMPTY_INITIAL;
      const [challenge, criteria, prizes] = await Promise.all([
        getChallenge(id, { signal }),
        getCriteria(id, { signal }),
        getPrizes(id, { signal }),
      ]);
      return { challenge, criteria, prizes };
    },
    [id],
  );

  if (!id) {
    return <ChallengeEditorForm key="new" challengeId={null} initial={EMPTY_INITIAL} />;
  }

  if (state.status !== "ready") {
    return (
      <Layout
        height="fill"
        contentWidth={720}
        header={
          <PageHeader
            title="Edit challenge"
            description="Update the challenge draft, acceptance criteria, prizes, and publishing state."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <StateView
              state={state}
              onRetry={state.reload}
              render={() => null}
              emptyTitle="Challenge not found"
              emptyDescription="The challenge could not be loaded. It may have been removed."
              emptyActions={
                <Button label="Back to overview" variant="secondary" href="/company" />
              }
              skeletonRows={6}
            />
          </LayoutContent>
        }
      />
    );
  }

  return <ChallengeEditorForm key={id} challengeId={id} initial={state.data} />;
}

function ChallengeEditorForm({
  challengeId,
  initial,
}: {
  challengeId: string | null;
  initial: EditorInitial;
}) {
  const navigate = useNavigate();
  const showToast = useToast();
  const saveAction = useAction();
  const publishAction = useAction();

  const [step, setStep] = useState(0);
  const [attempted, setAttempted] = useState<ReadonlySet<number>>(new Set());
  const [savedId, setSavedId] = useState<string | null>(challengeId);
  const [publishOpen, setPublishOpen] = useState(false);
  const publishedIdRef = useRef<string | null>(null);

  const [title, setTitle] = useState(initial.challenge?.title ?? "");
  const [description, setDescription] = useState(initial.challenge?.description ?? "");
  const [deadline, setDeadline] = useState(initial.challenge?.deadline ?? "");
  const [tagsInput, setTagsInput] = useState(initial.challenge?.tags?.join(", ") ?? "");
  const [enterpriseId, setEnterpriseId] = useState(initial.challenge?.enterpriseId ?? "");
  const [criteria, setCriteria] = useState<AcceptanceCriterion[]>(() =>
    initial.criteria.map((criterion) => ({ ...criterion })),
  );
  const [prizes, setPrizes] = useState<Prize[]>(() =>
    initial.prizes.map((prize) => ({ ...prize })),
  );

  const tags = parseTags(tagsInput);

  const titleError = title.trim() ? undefined : "Enter a title for the challenge.";
  const descriptionError = description.trim()
    ? undefined
    : "Describe what participants need to build.";
  const deadlineError = !deadline.trim()
    ? "Enter a submission deadline."
    : Number.isNaN(new Date(deadline.trim()).getTime())
      ? "Use an ISO 8601 date-time, for example 2026-12-31T23:59:00Z."
      : undefined;
  const enterpriseIdError = enterpriseId.trim()
    ? undefined
    : "Enter the company workspace ID for this challenge.";

  const basicsErrors = [titleError, descriptionError, deadlineError, enterpriseIdError].filter(
    (message): message is string => Boolean(message),
  );

  const criteriaErrors = criteria.flatMap((criterion, index) => {
    const errors: string[] = [];
    if (!criterion.id.trim()) errors.push(`Criterion ${index + 1}: enter an id.`);
    if (!criterion.description.trim()) {
      errors.push(`Criterion ${index + 1}: enter a description.`);
    }
    if (!Number.isFinite(criterion.weight) || criterion.weight <= 0) {
      errors.push(`Criterion ${index + 1}: weight must be greater than 0.`);
    }
    return errors;
  });

  const prizesErrors = prizes.flatMap((prize, index) => {
    const errors: string[] = [];
    if (!Number.isInteger(prize.rank) || prize.rank < 1) {
      errors.push(`Prize ${index + 1}: rank must be a whole number starting at 1.`);
    }
    if (!Number.isFinite(prize.amount) || prize.amount <= 0) {
      errors.push(`Prize ${index + 1}: amount must be greater than 0.`);
    }
    if (!prize.currency.trim()) {
      errors.push(`Prize ${index + 1}: enter a currency code.`);
    }
    return errors;
  });

  const stepErrors: string[][] = [basicsErrors, criteriaErrors, prizesErrors, [], []];

  const markAttempted = (index: number) => {
    setAttempted((previous) => new Set(previous).add(index));
  };

  const errorsForStep = (index: number): string[] => stepErrors[index] ?? [];
  const currentErrors = attempted.has(step) ? errorsForStep(step) : [];
  const showBasicsErrors = attempted.has(0);
  const showCriteriaErrors = attempted.has(1);
  const showPrizesErrors = attempted.has(2);

  const updateCriterion = (index: number, patch: Partial<AcceptanceCriterion>) => {
    setCriteria((previous) =>
      previous.map((criterion, position) =>
        position === index ? { ...criterion, ...patch } : criterion,
      ),
    );
  };

  const addCriterion = () => {
    setCriteria((previous) => [
      ...previous,
      { id: createCriterionId(), description: "", weight: 1, testCommand: "" },
    ]);
  };

  const removeCriterion = (index: number) => {
    setCriteria((previous) => previous.filter((_, position) => position !== index));
  };

  const updatePrize = (index: number, patch: Partial<Prize>) => {
    setPrizes((previous) =>
      previous.map((prize, position) =>
        position === index ? { ...prize, ...patch } : prize,
      ),
    );
  };

  const addPrize = () => {
    setPrizes((previous) => [
      ...previous,
      { rank: previous.length + 1, amount: 0, currency: "" },
    ]);
  };

  const removePrize = (index: number) => {
    setPrizes((previous) => previous.filter((_, position) => position !== index));
  };

  const validateAll = (): boolean => {
    const firstBroken = stepErrors.findIndex((errors) => errors.length > 0);
    if (firstBroken === -1) return true;
    markAttempted(firstBroken);
    setStep(firstBroken);
    return false;
  };

  const goBack = () => setStep((current) => Math.max(0, current - 1));

  const goNext = () => {
    if (errorsForStep(step).length > 0) {
      markAttempted(step);
      return;
    }
    if (step === 3) {
      if (!validateAll()) return;
      setStep(4);
      return;
    }
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  };

  const persist = async (): Promise<string> => {
    const body: ChallengeCreate = {
      title: title.trim(),
      description: description.trim(),
      enterpriseId: enterpriseId.trim(),
      deadline: deadline.trim(),
      ...(tags.length > 0 ? { tags } : {}),
    };

    const currentId = challengeId ?? savedId;
    const saved = currentId
      ? await challengesApi.update(currentId, body)
      : await challengesApi.create(body);
    const persistedId = saved?.id ?? currentId;
    if (!persistedId) {
      throw new Error("The challenge was saved, but the server did not return an id.");
    }

    await challengesApi.setCriteria(
      persistedId,
      criteria.map((criterion) => ({
        id: criterion.id.trim(),
        description: criterion.description.trim(),
        weight: criterion.weight,
        ...(criterion.testCommand?.trim()
          ? { testCommand: criterion.testCommand.trim() }
          : {}),
      })),
    );

    await challengesApi.setPrizes(
      persistedId,
      prizes.map((prize) => ({
        rank: prize.rank,
        amount: prize.amount,
        currency: prize.currency.trim(),
      })),
    );

    return persistedId;
  };

  const handleSaveDraft = async () => {
    if (!validateAll()) return;
    saveAction.clearError();
    const succeeded = await saveAction.run(async () => {
      const id = await persist();
      setSavedId(id);
    });
    if (succeeded) {
      showToast({ body: "Draft saved.", uniqueID: "challenge-draft-saved" });
    }
  };

  const handlePublishClick = () => {
    if (!validateAll()) return;
    publishAction.clearError();
    publishedIdRef.current = null;
    setPublishOpen(true);
  };

  const handlePublish = async () => {
    const succeeded = await publishAction.run(async () => {
      const id = await persist();
      setSavedId(id);
      await challengesApi.publish(id);
      publishedIdRef.current = id;
    });
    const targetId = publishedIdRef.current;
    setPublishOpen(false);
    if (!succeeded || !targetId) return;
    showToast({ body: "Challenge published.", uniqueID: "challenge-published" });
    navigate(`/challenges/${targetId}`);
  };

  const actionError = publishAction.error ?? saveAction.error;
  const dismissActionError = () => {
    publishAction.clearError();
    saveAction.clearError();
  };

  return (
    <>
      <Layout
        height="fill"
        contentWidth={720}
        padding={5}
        defaultHasDividers
        header={
          <LayoutHeader hasDivider={false}>
            <VStack gap={5}>
              <HStack wrap="wrap" gap={3} vAlign="center">
                <StackItem size="fill">
                  <VStack gap={1}>
                    <Heading level={1}>
                      {challengeId ? "Edit challenge" : "New challenge"}
                    </Heading>
                    <Text type="supporting" color="secondary">
                      Save a draft anytime. Publishing makes the challenge visible to developers.
                    </Text>
                  </VStack>
                </StackItem>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  {initial.challenge?.status ? <StatusBadge status={initial.challenge.status} /> : null}
                  <Button
                    label="Cancel"
                    variant="ghost"
                    onClick={() => navigate("/company")}
                  />
                </HStack>
              </HStack>
              <Stepper
                activeStep={step}
                orientation="horizontal"
                onStepClick={(index) => setStep(index)}
                label="Challenge editor progress"
                density="balanced"
                indicatorPosition="on-track"
              >
                {STEPS.map((item, index) => (
                  <Step
                    key={item.label}
                    step={index}
                    label={item.label}
                    status={
                      attempted.has(index) && errorsForStep(index).length > 0
                        ? "error"
                        : undefined
                    }
                  />
                ))}
              </Stepper>
            </VStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent role="main">
            <VStack gap={5}>
              {actionError ? (
                <Banner
                  status="error"
                  title="Could not save the challenge"
                  description={actionError}
                  isDismissable
                  onDismiss={dismissActionError}
                />
              ) : null}

              {currentErrors.length > 0 ? (
                <Banner
                  status="error"
                  title="Check this step before continuing"
                  description={
                    <VStack gap={1}>
                      {currentErrors.map((message) => (
                        <Text key={message} type="supporting">
                          {message}
                        </Text>
                      ))}
                    </VStack>
                  }
                />
              ) : null}

              {step === 0 ? (
                <VStack gap={5}>
                  <SectionHeading
                    title="Basics"
                    description="Set the core brief developers will see before they register or submit."
                  />
                  <FormLayout defaultOptionality="optional">
                    <TextInput
                      label="Title"
                      value={title}
                      onChange={setTitle}
                      isRequired
                      placeholder="Build an open-source tool for..."
                      status={
                        showBasicsErrors && titleError
                          ? { type: "error", message: titleError }
                          : undefined
                      }
                    />
                    <TextArea
                      label="Description"
                      value={description}
                      onChange={setDescription}
                      isRequired
                      rows={5}
                      placeholder="Explain the problem, the expected outcome, and how submissions are evaluated."
                      status={
                        showBasicsErrors && descriptionError
                          ? { type: "error", message: descriptionError }
                          : undefined
                      }
                    />
                    <TextInput
                      label="Deadline"
                      value={deadline}
                      onChange={setDeadline}
                      isRequired
                      placeholder="2026-12-31T23:59:00Z"
                      description="ISO 8601 date-time. UTC is recommended."
                      status={
                        showBasicsErrors && deadlineError
                          ? { type: "error", message: deadlineError }
                          : undefined
                      }
                    />
                    <TextInput
                      label="Tags"
                      value={tagsInput}
                      onChange={setTagsInput}
                      isOptional
                      placeholder="cloud, ai, web"
                      description="Comma-separated tags."
                    />
                    <TextInput
                      label="Company workspace ID"
                      value={enterpriseId}
                      onChange={setEnterpriseId}
                      isRequired
                      placeholder="Workspace identifier"
                      description="The identifier for the company workspace that owns this challenge."
                      status={
                        showBasicsErrors && enterpriseIdError
                          ? { type: "error", message: enterpriseIdError }
                          : undefined
                      }
                    />
                  </FormLayout>
                </VStack>
              ) : null}

              {step === 1 ? (
                <VStack gap={5}>
                  <SectionHeading
                    title="Acceptance criteria"
                    description="Define how submissions will be evaluated. Add weights and optional sandbox test commands."
                    actions={
                      <Button
                        label="Add criterion"
                        variant="secondary"
                        size="sm"
                        onClick={addCriterion}
                      />
                    }
                  />
                  {criteria.length === 0 ? (
                    <EmptyState
                      title="No acceptance criteria yet"
                      description="Add criteria when you want submissions evaluated against specific checks. You can still save a draft without them."
                      actions={
                        <Button
                          label="Add criterion"
                          variant="primary"
                          size="sm"
                          onClick={addCriterion}
                        />
                      }
                    />
                  ) : (
                    <VStack gap={4}>
                      {criteria.map((criterion, index) => (
                        <VStack key={index} gap={3}>
                          {index > 0 ? <Divider /> : null}
                          <Grid
                            columns={{ minWidth: 190, repeat: "fit" }}
                            gap={3}
                          >
                            <TextInput
                              label="Criterion ID"
                              value={criterion.id}
                              onChange={(value) =>
                                updateCriterion(index, { id: value })
                              }
                              isRequired
                              status={
                                showCriteriaErrors && !criterion.id.trim()
                                  ? { type: "error", message: "Enter a criterion id." }
                                  : undefined
                              }
                            />
                            <TextInput
                              label="Description"
                              value={criterion.description}
                              onChange={(value) =>
                                updateCriterion(index, { description: value })
                              }
                              isRequired
                              status={
                                showCriteriaErrors && !criterion.description.trim()
                                  ? {
                                      type: "error",
                                      message: "Enter a description.",
                                    }
                                  : undefined
                              }
                            />
                            <NumberInput
                              label="Weight"
                              value={criterion.weight}
                              onChange={(value) =>
                                updateCriterion(index, { weight: value })
                              }
                              min={0}
                              step={1}
                              isRequired
                              description="Higher values count more in evaluation."
                              status={
                                showCriteriaErrors &&
                                (!Number.isFinite(criterion.weight) ||
                                  criterion.weight <= 0)
                                  ? {
                                      type: "error",
                                      message: "Weight must be greater than 0.",
                                    }
                                  : undefined
                              }
                            />
                            <TextInput
                              label="Test command"
                              value={criterion.testCommand ?? ""}
                              onChange={(value) =>
                                updateCriterion(index, { testCommand: value })
                              }
                              isOptional
                              placeholder="npm test"
                              description="Optional command run during automated verification."
                            />
                          </Grid>
                          <HStack hAlign="end">
                            <Button
                              label="Remove criterion"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeCriterion(index)}
                            />
                          </HStack>
                        </VStack>
                      ))}
                    </VStack>
                  )}
                </VStack>
              ) : null}

              {step === 2 ? (
                <VStack gap={5}>
                  <SectionHeading
                    title="Prizes"
                    description="Add a prize for each ranking position you want to reward."
                    actions={
                      <Button
                        label="Add prize"
                        variant="secondary"
                        size="sm"
                        onClick={addPrize}
                      />
                    }
                  />
                  {prizes.length === 0 ? (
                    <EmptyState
                      title="No prizes configured"
                      description="Add prizes if this challenge awards winners. You can still save a draft without prizes."
                      actions={
                        <Button
                          label="Add prize"
                          variant="primary"
                          size="sm"
                          onClick={addPrize}
                        />
                      }
                    />
                  ) : (
                    <VStack gap={4}>
                      {prizes.map((prize, index) => (
                        <VStack key={index} gap={3}>
                          {index > 0 ? <Divider /> : null}
                          <Grid
                            columns={{ minWidth: 150, repeat: "fit" }}
                            gap={3}
                          >
                            <NumberInput
                              label="Rank"
                              value={prize.rank}
                              onChange={(value) =>
                                updatePrize(index, { rank: value })
                              }
                              min={1}
                              step={1}
                              isIntegerOnly
                              isRequired
                              status={
                                showPrizesErrors &&
                                (!Number.isInteger(prize.rank) || prize.rank < 1)
                                  ? {
                                      type: "error",
                                      message: "Rank must be a whole number starting at 1.",
                                    }
                                  : undefined
                              }
                            />
                            <NumberInput
                              label="Amount"
                              value={prize.amount}
                              onChange={(value) =>
                                updatePrize(index, { amount: value })
                              }
                              min={0}
                              step={10}
                              isRequired
                              status={
                                showPrizesErrors &&
                                (!Number.isFinite(prize.amount) || prize.amount <= 0)
                                  ? {
                                      type: "error",
                                      message: "Amount must be greater than 0.",
                                    }
                                  : undefined
                              }
                            />
                            <TextInput
                              label="Currency"
                              value={prize.currency}
                              onChange={(value) =>
                                updatePrize(index, { currency: value })
                              }
                              isRequired
                              placeholder="TND"
                              description="Three-letter currency code."
                              status={
                                showPrizesErrors && !prize.currency.trim()
                                  ? {
                                      type: "error",
                                      message: "Enter a currency code.",
                                    }
                                  : undefined
                              }
                            />
                          </Grid>
                          <HStack hAlign="end">
                            <Button
                              label="Remove prize"
                              variant="ghost"
                              size="sm"
                              onClick={() => removePrize(index)}
                            />
                          </HStack>
                        </VStack>
                      ))}
                    </VStack>
                  )}
                </VStack>
              ) : null}

              {step === 3 ? (
                <VStack gap={5}>
                  <SectionHeading
                    title="Review"
                    description="Confirm the details before saving or publishing."
                  />
                  <MetadataList>
                    <MetadataListItem label="Title">
                      {title.trim() || "—"}
                    </MetadataListItem>
                    <MetadataListItem label="Description">
                      {description.trim() || "—"}
                    </MetadataListItem>
                    <MetadataListItem label="Deadline">
                      {deadline.trim() ? formatDateTime(deadline.trim()) : "—"}
                    </MetadataListItem>
                    <MetadataListItem label="Tags">
                      {tags.length > 0 ? tags.join(", ") : "—"}
                    </MetadataListItem>
                    <MetadataListItem label="Company workspace ID">
                      {enterpriseId.trim() || "—"}
                    </MetadataListItem>
                  </MetadataList>

                  <VStack gap={3}>
                    <SectionHeading
                      level={3}
                      title="Acceptance criteria"
                      description={
                        criteria.length > 0
                          ? `${criteria.length} defined`
                          : "None added"
                      }
                    />
                    {criteria.length === 0 ? (
                      <Text type="supporting" color="secondary">
                        No acceptance criteria added.
                      </Text>
                    ) : (
                      <VStack gap={2}>
                        {criteria.map((criterion, index) => (
                          <VStack key={index} gap={1}>
                            <Text>
                              {index + 1}. {criterion.description.trim() || "(no description)"}
                            </Text>
                            <Text type="supporting" color="secondary">
                              Weight: {criterion.weight}
                              {criterion.testCommand?.trim()
                                ? ` · Test: ${criterion.testCommand.trim()}`
                                : ""}
                            </Text>
                          </VStack>
                        ))}
                      </VStack>
                    )}
                  </VStack>

                  <VStack gap={3}>
                    <SectionHeading
                      level={3}
                      title="Prizes"
                      description={
                        prizes.length > 0 ? `${prizes.length} configured` : "None configured"
                      }
                    />
                    {prizes.length === 0 ? (
                      <Text type="supporting" color="secondary">
                        No prizes configured.
                      </Text>
                    ) : (
                      <VStack gap={2}>
                        {prizes.map((prize, index) => (
                          <Text key={index}>
                            #{prize.rank} ·{" "}
                            {prize.currency.trim()
                              ? formatCurrency(prize.amount, prize.currency.trim())
                              : String(prize.amount)}
                          </Text>
                        ))}
                      </VStack>
                    )}
                  </VStack>
                </VStack>
              ) : null}

              {step === 4 ? (
                <VStack gap={5}>
                  <SectionHeading
                    title="Publish"
                    description="Publishing makes the challenge visible to developers."
                  />
                  <Banner
                    status="info"
                    title="Ready to publish"
                    description="Publishing saves the current details, criteria, and prizes, then makes the challenge public."
                  />
                  <MetadataList>
                    <MetadataListItem label="Title">
                      {title.trim() || "—"}
                    </MetadataListItem>
                    <MetadataListItem label="Deadline">
                      {deadline.trim() ? formatDateTime(deadline.trim()) : "—"}
                    </MetadataListItem>
                    <MetadataListItem label="Criteria">
                      {String(criteria.length)}
                    </MetadataListItem>
                    <MetadataListItem label="Prizes">
                      {String(prizes.length)}
                    </MetadataListItem>
                    {initial.challenge?.status ? (
                      <MetadataListItem label="Current status">
                        <StatusBadge status={initial.challenge.status} />
                      </MetadataListItem>
                    ) : null}
                  </MetadataList>
                  <Text type="supporting" color="secondary">
                    After publishing, you’ll be taken to the public challenge page.
                  </Text>
                </VStack>
              ) : null}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <HStack wrap="wrap" gap={3} vAlign="center" hAlign="between">
              <HStack gap={3} vAlign="center" wrap="wrap">
                <Button
                  label="Back"
                  variant="secondary"
                  isDisabled={step === 0}
                  onClick={goBack}
                />
                <Text type="supporting" color="secondary">
                  Step {step + 1} of {STEPS.length}
                </Text>
              </HStack>
              <HStack gap={3} vAlign="center" wrap="wrap">
                <Button
                  label="Save draft"
                  variant="secondary"
                  isLoading={saveAction.isPending}
                  onClick={handleSaveDraft}
                />
                {step < 3 ? (
                  <Button label="Next" variant="primary" onClick={goNext} />
                ) : step === 3 ? (
                  <Button
                    label="Continue to publish"
                    variant="primary"
                    onClick={goNext}
                  />
                ) : (
                  <Button
                    label="Publish challenge"
                    variant="primary"
                    onClick={handlePublishClick}
                  />
                )}
              </HStack>
            </HStack>
          </LayoutFooter>
        }
      />

      <ConfirmAction
        isOpen={publishOpen}
        title="Publish this challenge?"
        description="Publishing saves the current details, criteria, and prizes, then makes the challenge visible to developers."
        actionLabel="Publish challenge"
        actionVariant="primary"
        isActionLoading={publishAction.isPending}
        onAction={handlePublish}
        onOpenChange={setPublishOpen}
      />
    </>
  );
}
