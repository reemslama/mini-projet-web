import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Section } from "@astryxdesign/core/Section";
import { VStack, HStack, StackItem } from "@astryxdesign/core/Stack";
import { Text, Heading } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import {
  AcademicCapIcon,
  BuildingOffice2Icon,
  CheckIcon,
  ClipboardDocumentListIcon,
  CodeBracketIcon,
  ShieldCheckIcon,
  TrophyIcon,
} from "@heroicons/react/24/outline";
import {
  challengesApi,
  type Challenge,
  type Prize,
} from "../../api-clients/ms1-challenges";
import {
  reputationApi,
  type RankingEntry,
} from "../../api-clients/ms6-reputation";
import { useAuth } from "../../core/auth/auth";
import { useAsyncData } from "../../app/view-state";
import {
  StateView,
  SectionHeading,
  StatusBadge,
  formatCurrency,
  formatDate,
} from "../../app/ui";

type HeroSpotlight = {
  challenge: Challenge | null;
  prizes: Prize[] | null;
  topDeveloper: RankingEntry | null;
};

function StatBlock({ value, label }: { value: string; label: string }) {
  return (
    <VStack gap={0}>
      <Text size="2xl" weight="semibold" hasTabularNumbers>
        {value}
      </Text>
      <Text type="supporting" color="secondary">
        {label}
      </Text>
    </VStack>
  );
}

function HeroStats() {
  const state = useAsyncData(async () => {
    const [challengePage, rankingsResult] = await Promise.all([
      challengesApi.list({ size: 20 }),
      reputationApi.rankings(),
    ]);
    const rankings = Array.isArray(rankingsResult) ? rankingsResult : [];
    const challenges = Array.isArray(challengePage.content) ? challengePage.content : [];
    return {
      totalChallenges: challengePage.totalElements ?? challenges.length,
      rankedDevelopers: rankings.length,
      topScore: rankings[0]?.score,
    };
  }, []);

  return (
    <StateView
      state={state}
      onRetry={state.reload}
      skeletonRows={1}
      render={({ totalChallenges, rankedDevelopers, topScore }) => (
        <HStack gap={8} wrap="wrap">
          <StatBlock value={String(totalChallenges)} label="Challenges" />
          <StatBlock value={String(rankedDevelopers)} label="Ranked developers" />
          <StatBlock
            value={topScore === undefined || topScore === null ? "—" : String(topScore)}
            label="Top reputation score"
          />
        </HStack>
      )}
    />
  );
}

function prizeSummary(prizes: Prize[] | null): string {
  if (prizes === null) return "Prize details unavailable";
  if (prizes.length === 0) return "No prizes announced";
  const currency = prizes[0]?.currency ?? "EUR";
  const total = prizes.reduce((sum, prize) => sum + (prize.amount ?? 0), 0);
  return formatCurrency(total, currency);
}

function SpotlightCard({
  challenge,
  prizes,
}: {
  challenge: Challenge | null;
  prizes: Prize[] | null;
}) {
  if (!challenge) {
    return (
      <Card padding={5}>
        <VStack gap={2}>
          <Text type="body" weight="semibold">
            No challenge published yet
          </Text>
          <Text type="supporting" color="secondary">
            The first open challenge will appear here as soon as a company publishes it.
          </Text>
        </VStack>
      </Card>
    );
  }

  const href = challenge.id ? `/challenges/${challenge.id}` : "/challenges";

  return (
    <Card padding={5} elevation="low">
      <VStack gap={4}>
        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
          <Text type="supporting" color="secondary" weight="semibold">
            Featured challenge
          </Text>
          <StatusBadge status={challenge.status} />
        </HStack>
        <VStack gap={2}>
          <Heading level={3} maxLines={2} textWrap="balance">
            <Link href={href}>{challenge.title}</Link>
          </Heading>
          <Text type="body" color="secondary" maxLines={3}>
            {challenge.description}
          </Text>
        </VStack>
        {challenge.tags && challenge.tags.length > 0 ? (
          <HStack gap={1} wrap="wrap">
            {challenge.tags.slice(0, 4).map((tag) => (
              <Badge key={tag} label={tag} variant="neutral" />
            ))}
          </HStack>
        ) : null}
        <Divider />
        <HStack gap={4} vAlign="end" hAlign="between" wrap="wrap">
          <VStack gap={0}>
            <Text type="supporting" color="secondary">
              Prize pool
            </Text>
            <Text type="body" weight="semibold" hasTabularNumbers>
              {prizeSummary(prizes)}
            </Text>
          </VStack>
          <VStack gap={0} hAlign="end">
            <Text type="supporting" color="secondary">
              Deadline
            </Text>
            <Text type="body" weight="semibold" hasTabularNumbers>
              {formatDate(challenge.deadline)}
            </Text>
          </VStack>
        </HStack>
        <Link href={href} type="body" weight="semibold">
          View challenge
        </Link>
      </VStack>
    </Card>
  );
}

function ProofPoint({
  icon,
  title,
  description,
}: {
  icon: typeof ShieldCheckIcon;
  title: string;
  description: string;
}) {
  return (
    <HStack gap={2} vAlign="start">
      <Icon icon={icon} size="sm" color="secondary" />
      <VStack gap={0}>
        <Text type="supporting" weight="semibold">
          {title}
        </Text>
        <Text type="supporting" color="secondary">
          {description}
        </Text>
      </VStack>
    </HStack>
  );
}

function HeroShowcase() {
  const state = useAsyncData<HeroSpotlight>(async () => {
    const [challengePage, rankingsResult] = await Promise.all([
      challengesApi.list({ size: 20 }),
      reputationApi.rankings(),
    ]);
    const rankings = Array.isArray(rankingsResult) ? rankingsResult : [];
    const challenges = Array.isArray(challengePage.content) ? challengePage.content : [];
    const openChallenge =
      challenges.find(
        (challenge) =>
          challenge.status === "PUBLISHED" ||
          challenge.status === "IN_PROGRESS" ||
          challenge.status === "JUDGING",
      ) ?? challenges[0] ?? null;

    let prizes: Prize[] | null = [];
    if (openChallenge?.id) {
      try {
        prizes = await challengesApi.prizes(openChallenge.id);
      } catch {
        prizes = null;
      }
    }

    return {
      challenge: openChallenge,
      prizes,
      topDeveloper: rankings[0] ?? null,
    };
  }, []);

  return (
    <StateView
      state={state}
      onRetry={state.reload}
      skeletonRows={3}
      render={({ challenge, prizes, topDeveloper }) => (
        <VStack gap={4}>
          <SpotlightCard challenge={challenge} prizes={prizes} />
          <Grid columns={{ minWidth: 180, max: 2 }} gap={3} align="stretch">
            <Card padding={4} height="100%">
              <VStack gap={2} height="100%">
                <HStack gap={2} vAlign="center">
                  <Icon icon={TrophyIcon} size="sm" color="secondary" />
                  <Text type="supporting" color="secondary">
                    Reputation teaser
                  </Text>
                </HStack>
                {topDeveloper ? (
                  <VStack gap={0}>
                    <Text type="body" weight="semibold" maxLines={1}>
                      {topDeveloper.displayName ?? "Unnamed developer"}
                    </Text>
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {`${topDeveloper.score ?? "—"} reputation points`}
                    </Text>
                  </VStack>
                ) : (
                  <Text type="supporting" color="secondary">
                    Rankings appear after verified challenge results.
                  </Text>
                )}
                <StackItem size="fill" />
                <Link href="/leaderboard" type="supporting" weight="medium">
                  View leaderboard
                </Link>
              </VStack>
            </Card>
            <Card padding={4} height="100%">
              <VStack gap={2} height="100%">
                <HStack gap={2} vAlign="center">
                  <Icon icon={ShieldCheckIcon} size="sm" color="secondary" />
                  <Text type="supporting" color="secondary">
                    Verification
                  </Text>
                </HStack>
                <Text type="body" weight="semibold">
                  Verified before it is scored
                </Text>
                <Text type="supporting" color="secondary">
                  Submissions run against acceptance criteria in a sandbox, then experts review the result.
                </Text>
              </VStack>
            </Card>
          </Grid>
        </VStack>
      )}
    />
  );
}

function Hero() {
  return (
    <Section paddingInline={6} paddingBlock={8}>
      <Grid columns={{ minWidth: 340, max: 2, repeat: "fit" }} gap={8} align="start">
        <VStack gap={6}>
          <VStack gap={4} maxWidth={640}>
            <Text type="label" color="secondary" weight="semibold">
              The competitive engineering marketplace
            </Text>
            <Heading level={1} type="display-2" textWrap="balance">
              Real challenges. Verified code. Earned reputation.
            </Heading>
            <Text type="large" color="secondary">
              Arène connects companies with developers through real technical challenges.
              Submit working code, pass sandbox checks, and build public proof of skill.
            </Text>
          </VStack>
          <HStack gap={3} wrap="wrap">
            <Button label="Explore challenges" variant="primary" size="lg" href="/challenges" />
            <Button label="For companies" variant="secondary" size="lg" href="/company/challenges/new" />
          </HStack>
          <VStack gap={4} maxWidth={560}>
            <Divider />
            <HeroStats />
            <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
              <ProofPoint
                icon={ShieldCheckIcon}
                title="Sandbox verified"
                description="Acceptance criteria run before expert scoring."
              />
              <ProofPoint
                icon={TrophyIcon}
                title="Public reputation"
                description="Verified outcomes contribute to rankings and badges."
              />
            </Grid>
          </VStack>
        </VStack>
        <HeroShowcase />
      </Grid>
    </Section>
  );
}

type FeaturedChallenge = {
  challenge: Challenge;
  prizes: Prize[] | null;
};

function FeaturedChallengeCard({ item }: { item: FeaturedChallenge }) {
  const { challenge, prizes } = item;
  const href = challenge.id ? `/challenges/${challenge.id}` : "/challenges";

  return (
    <Card padding={5} height="100%">
      <VStack gap={3} height="100%">
        <StackItem size="fill">
          <VStack gap={3}>
            <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
              <StatusBadge status={challenge.status} />
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {`Closes ${formatDate(challenge.deadline)}`}
              </Text>
            </HStack>
            <Heading level={3} maxLines={2}>
              <Link href={href}>{challenge.title}</Link>
            </Heading>
            <Text type="body" color="secondary" maxLines={3}>
              {challenge.description}
            </Text>
            {challenge.tags && challenge.tags.length > 0 ? (
              <HStack gap={1} wrap="wrap">
                {challenge.tags.slice(0, 4).map((tag) => (
                  <Badge key={tag} label={tag} variant="neutral" />
                ))}
              </HStack>
            ) : null}
          </VStack>
        </StackItem>
        <Divider />
        <HStack gap={3} vAlign="end" hAlign="between" wrap="wrap">
          <VStack gap={0}>
            <Text type="supporting" color="secondary">
              Prize pool
            </Text>
            <Text type="body" weight="semibold" hasTabularNumbers>
              {prizeSummary(prizes)}
            </Text>
          </VStack>
          <Link href={href} type="body" weight="semibold">
            View challenge
          </Link>
        </HStack>
      </VStack>
    </Card>
  );
}

function FeaturedChallenges() {
  const state = useAsyncData<FeaturedChallenge[]>(async () => {
    const page = await challengesApi.list({ size: 6 });
    const items = Array.isArray(page.content) ? page.content.slice(0, 3) : [];
    return Promise.all(
      items.map(async (challenge): Promise<FeaturedChallenge> => {
        if (!challenge.id) {
          return { challenge, prizes: [] };
        }
        try {
          const prizes = await challengesApi.prizes(challenge.id);
          return { challenge, prizes };
        } catch {
          return { challenge, prizes: null };
        }
      }),
    );
  }, []);

  return (
    <StateView
      state={state}
      onRetry={state.reload}
      emptyTitle="No challenges published yet"
      emptyDescription="Published challenges will appear here as soon as a company opens one."
      skeletonRows={3}
      render={(items) => (
        <Grid columns={{ minWidth: 280, max: 3 }} gap={4} align="stretch">
          {items.map((item, index) => (
            <FeaturedChallengeCard
              key={`${item.challenge.id ?? item.challenge.title}-${index}`}
              item={item}
            />
          ))}
        </Grid>
      )}
    />
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    label: "Publish",
    title: "A company defines the brief",
    icon: ClipboardDocumentListIcon,
    description:
      "Each challenge sets the problem, deadline, prize, and acceptance criteria up front.",
  },
  {
    label: "Build",
    title: "Developers submit real code",
    icon: CodeBracketIcon,
    description:
      "Submit the repository, branch, and commit you want evaluated — solo or with a team.",
  },
  {
    label: "Verify",
    title: "Work is checked and scored",
    icon: ShieldCheckIcon,
    description:
      "Automated sandbox checks run first. Experts then score submissions against the rubric.",
  },
  {
    label: "Earn",
    title: "Results become reputation",
    icon: TrophyIcon,
    description:
      "Winners get prizes and every verified outcome contributes to a public reputation profile.",
  },
] as const;

function HowItWorks() {
  return (
    <Section variant="muted" paddingInline={6} paddingBlock={8}>
      <VStack gap={8}>
        <VStack gap={2} maxWidth={640}>
          <Heading level={2} id="how-it-works" textWrap="balance">
            From challenge to verified reputation
          </Heading>
          <Text type="body" color="secondary">
            A clear process for companies posting work and developers proving skill.
          </Text>
        </VStack>
        <Grid columns={{ minWidth: 220, max: 4 }} gap={6}>
          {HOW_IT_WORKS_STEPS.map((step) => (
            <VStack key={step.label} gap={3}>
              <Divider />
              <HStack gap={2} vAlign="center">
                <Icon icon={step.icon} size="md" color="secondary" />
                <Text type="label" color="secondary" weight="semibold">
                  {step.label}
                </Text>
              </HStack>
              <Heading level={3}>{step.title}</Heading>
              <Text type="body" color="secondary">
                {step.description}
              </Text>
            </VStack>
          ))}
        </Grid>
      </VStack>
    </Section>
  );
}

const COMPANY_CAPABILITIES = [
  "Publish a challenge with a deadline, tags, prizes, and acceptance criteria.",
  "Review applications and assign experts with a scoring rubric.",
  "Track submissions and sandbox verdicts from one workspace.",
  "Select winners based on verified, scored results.",
] as const;

const DEVELOPER_CAPABILITIES = [
  "Find open challenges that match your skills.",
  "Submit a repository, branch, and commit for evaluation.",
  "See sandbox checks and expert feedback on your work.",
  "Earn reputation, badges, and a visible leaderboard rank.",
] as const;

function CapabilityRow({ children }: { children: string }) {
  return (
    <HStack gap={2} vAlign="start">
      <Icon icon={CheckIcon} size="sm" color="secondary" />
      <StackItem size="fill">
        <Text type="body" color="secondary">
          {children}
        </Text>
      </StackItem>
    </HStack>
  );
}

function AudienceSplit() {
  return (
    <Section paddingInline={6} paddingBlock={8}>
      <Grid columns={{ minWidth: 340, max: 2, repeat: "fit" }} gap={8}>
        <VStack gap={5}>
          <VStack gap={2} maxWidth={560}>
            <HStack gap={2} vAlign="center">
              <Icon icon={BuildingOffice2Icon} size="md" color="secondary" />
              <Text type="label" color="secondary" weight="semibold">
                For companies
              </Text>
            </HStack>
            <Heading level={2} textWrap="balance">
              Hire from real work, not claims
            </Heading>
            <Text type="body" color="secondary">
              Post a real technical challenge and evaluate developers on working code,
              automated checks, and expert review.
            </Text>
          </VStack>
          <VStack gap={3}>
            {COMPANY_CAPABILITIES.map((item) => (
              <CapabilityRow key={item}>{item}</CapabilityRow>
            ))}
          </VStack>
          <HStack>
            <Button label="Create a challenge" variant="secondary" href="/company/challenges/new" />
          </HStack>
        </VStack>

        <VStack gap={5}>
          <VStack gap={2} maxWidth={560}>
            <HStack gap={2} vAlign="center">
              <Icon icon={AcademicCapIcon} size="md" color="secondary" />
              <Text type="label" color="secondary" weight="semibold">
                For developers
              </Text>
            </HStack>
            <Heading level={2} textWrap="balance">
              Turn solved challenges into proof
            </Heading>
            <Text type="body" color="secondary">
              Pick a challenge, ship a solution, and build a reputation based on
              outcomes that can be verified.
            </Text>
          </VStack>
          <VStack gap={3}>
            {DEVELOPER_CAPABILITIES.map((item) => (
              <CapabilityRow key={item}>{item}</CapabilityRow>
            ))}
          </VStack>
          <HStack>
            <Button label="Browse challenges" variant="secondary" href="/challenges" />
          </HStack>
        </VStack>
      </Grid>
    </Section>
  );
}

function FinalCta() {
  const { isAuthenticated, login } = useAuth();

  return (
    <Section variant="muted" paddingInline={6} paddingBlock={8}>
      <VStack gap={4} maxWidth={640}>
        <Heading level={2} textWrap="balance">
          Ready to compete on real work?
        </Heading>
        <Text type="body" color="secondary">
          Explore open challenges, or sign in to register and submit your solution.
        </Text>
        <HStack gap={3} wrap="wrap">
          <Button label="Explore challenges" variant="primary" size="lg" href="/challenges" />
          {!isAuthenticated ? (
            <Button label="Sign in" variant="secondary" size="lg" onClick={() => login()} />
          ) : (
            <Button label="Go to profile" variant="secondary" size="lg" href="/profile" />
          )}
        </HStack>
      </VStack>
    </Section>
  );
}

export function LandingPage() {
  return (
    <Layout
      height="auto"
      contentWidth={1200}
      content={
        <LayoutContent role="main" padding={0}>
          <Hero />
          <Divider />
          <Section paddingInline={6} paddingBlock={8}>
            <VStack gap={6}>
              <SectionHeading
                title="Open challenges"
                description="Real briefs from companies, with clear criteria and visible rewards."
                level={2}
                actions={<Button label="View all challenges" variant="ghost" href="/challenges" />}
              />
              <FeaturedChallenges />
            </VStack>
          </Section>
          <HowItWorks />
          <AudienceSplit />
          <FinalCta />
        </LayoutContent>
      }
    />
  );
}
