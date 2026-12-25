import { useEffect } from "react";
import { useLocation } from "react-router-dom";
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
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  AcademicCapIcon,
  BeakerIcon,
  CheckIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentListIcon,
  CodeBracketIcon,
  FingerPrintIcon,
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
  DataTable,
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
    return {
      totalChallenges: challengePage.totalElements ?? (Array.isArray(challengePage.content) ? challengePage.content.length : 0),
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
          <StatBlock
            value={String(totalChallenges)}
            label="Challenges"
          />
          <StatBlock
            value={String(rankedDevelopers)}
            label="Ranked developers"
          />
          <StatBlock
            value={topScore === undefined ? "—" : String(topScore)}
            label="Top reputation score"
          />
        </HStack>
      )}
    />
  );
}

function prizeSummary(prizes: Prize[] | null): string {
  if (prizes === null) return "Prize unavailable";
  if (prizes.length === 0) return "No prizes announced";
  const currency = prizes[0]?.currency ?? "EUR";
  const total = prizes.reduce((sum, prize) => sum + prize.amount, 0);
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
            The first open challenge will appear here as soon as a company
            publishes it.
          </Text>
        </VStack>
      </Card>
    );
  }

  const href = challenge.id ? `/challenges/${challenge.id}` : "/challenges";

  return (
    <Card padding={5} elevation="low">
      <VStack gap={3}>
        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
          <StatusBadge status={challenge.status} />
          <Text type="supporting" color="secondary">
            {`Deadline ${formatDate(challenge.deadline)}`}
          </Text>
        </HStack>
        <VStack gap={2}>
          <Heading level={3} maxLines={2}>
            <Link href={href}>{challenge.title}</Link>
          </Heading>
          <Text type="body" color="secondary" maxLines={2}>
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
        <HStack gap={3} vAlign="end" hAlign="between" wrap="wrap">
          <VStack gap={0}>
            <Text type="supporting" color="secondary">
              Prize pool
            </Text>
            <Text type="body" weight="semibold">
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

function TopDeveloperCard({ developer }: { developer: RankingEntry | null }) {
  return (
    <Card padding={4} height="100%">
      <VStack gap={2} height="100%">
        <HStack gap={2} vAlign="center">
          <Icon icon={TrophyIcon} size="sm" color="secondary" />
          <Text type="supporting" color="secondary">
            Top ranked developer
          </Text>
        </HStack>
        {developer ? (
          <VStack gap={0}>
            <Text type="body" weight="semibold" maxLines={1}>
              {developer.displayName ?? "Unnamed developer"}
            </Text>
            <Text type="supporting" color="secondary" hasTabularNumbers>
              {`${developer.score ?? "—"} reputation points`}
            </Text>
          </VStack>
        ) : (
          <Text type="supporting" color="secondary">
            No ranked developers yet.
          </Text>
        )}
        <StackItem size="fill" />
        <Link href="/leaderboard" type="supporting" weight="medium">
          View leaderboard
        </Link>
      </VStack>
    </Card>
  );
}

function SandboxCard() {
  return (
    <Card padding={4} height="100%">
      <VStack gap={2} height="100%">
        <HStack gap={2} vAlign="center">
          <Icon icon={ShieldCheckIcon} size="sm" color="secondary" />
          <Text type="supporting" color="secondary">
            Verification
          </Text>
        </HStack>
        <VStack gap={1}>
          <Text type="body" weight="semibold">
            Verified in a sandbox
          </Text>
          <Text type="supporting" color="secondary">
            Acceptance criteria run against each submission before experts
            score the work.
          </Text>
        </VStack>
        <StackItem size="fill" />
        <Link href="/#how-it-works" type="supporting" weight="medium">
          How it works
        </Link>
      </VStack>
    </Card>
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
        <VStack gap={3}>
          <SpotlightCard challenge={challenge} prizes={prizes} />
          <Grid columns={{ minWidth: 180, max: 2 }} gap={3} align="stretch">
            <TopDeveloperCard developer={topDeveloper} />
            <SandboxCard />
          </Grid>
        </VStack>
      )}
    />
  );
}

function Hero() {
  return (
    <Section paddingInline={6} paddingBlock={8}>
      <Grid
        columns={{ minWidth: 340, max: 2, repeat: "fit" }}
        gap={8}
        align="center"
      >
        <VStack gap={6}>
          <VStack gap={4} maxWidth={560}>
            <Heading level={1} type="display-2" textWrap="balance">
              Real challenges. Verified code.
            </Heading>
            <Text type="large" color="secondary">
              Arène runs company hackathons and bounties from brief to verdict.
              Submit a repository, see the sandbox checks and expert scores, and
              build a public reputation.
            </Text>
          </VStack>
          <HStack gap={3} wrap="wrap">
            <Button
              label="Explore challenges"
              variant="primary"
              size="lg"
              href="/challenges"
            />
            <Button
              label="Create a challenge"
              variant="secondary"
              size="lg"
              href="/company/challenges/new"
            />
          </HStack>
          <VStack gap={4} maxWidth={560}>
            <Divider />
            <HeroStats />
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
              <Text type="supporting" color="secondary">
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
            <Text type="body" weight="semibold">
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
    const items = Array.isArray(page.content) ? page.content.slice(0, 6) : [];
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
    label: "Register",
    title: "Find a challenge and enter",
    icon: ClipboardDocumentListIcon,
    description:
      "Companies publish the brief, criteria, deadline and prizes. Developers apply solo or with a team.",
  },
  {
    label: "Submit",
    title: "Send your repository",
    icon: CodeBracketIcon,
    description:
      "Submit the repository, branch and commit you want evaluated for the challenge.",
  },
  {
    label: "Verify",
    title: "Get checked and scored",
    icon: ShieldCheckIcon,
    description:
      "Acceptance criteria run in a sandbox, similarity is checked, and experts score the work against a rubric.",
  },
  {
    label: "Rank",
    title: "Earn reputation and prizes",
    icon: TrophyIcon,
    description:
      "Passed submissions and wins build public reputation. Winners and rankings appear on the leaderboard.",
  },
] as const;

function HowItWorks() {
  return (
    <Section variant="muted" paddingInline={6} paddingBlock={8}>
      <VStack gap={8}>
        <VStack gap={2} maxWidth={640}>
          <Heading level={2} id="how-it-works">
            From open challenge to public ranking
          </Heading>
          <Text type="body" color="secondary">
            Four clear stages, from the brief to the final ranking.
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
  "Publish a challenge with a deadline, tags, prizes and weighted acceptance criteria.",
  "Review applications from solo developers and teams.",
  "Assign experts and rubrics, then declare winners from the scored submissions.",
  "Follow submissions and sandbox verdicts from one workspace.",
] as const;

const DEVELOPER_CAPABILITIES = [
  "Register solo or with a team on any open challenge.",
  "Submit a repository URL, branch and commit.",
  "Track sandbox checks and the expert verdict for each submission.",
  "Earn reputation, badges and a place on the leaderboard.",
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
      <VStack gap={8}>
        <VStack gap={2} maxWidth={640}>
          <Heading level={2}>For companies and for developers</Heading>
          <Text type="body" color="secondary">
            Both sides work from the same challenge record, from publication to
            final verdict.
          </Text>
        </VStack>
        <Grid columns={{ minWidth: 300, max: 2 }} gap={8}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={3}>For companies</Heading>
              <Text type="body" color="secondary">
                Open a challenge, collect applications and judge work against
                your own criteria.
              </Text>
            </VStack>
            <VStack gap={3}>
              {COMPANY_CAPABILITIES.map((capability) => (
                <CapabilityRow key={capability}>{capability}</CapabilityRow>
              ))}
            </VStack>
            <HStack>
              <Link href="/company/challenges/new" type="body" weight="semibold">
                Create a challenge
              </Link>
            </HStack>
          </VStack>

          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={3}>For developers</Heading>
              <Text type="body" color="secondary">
                Join with a team or solo, submit your repository and see exactly
                how it was scored.
              </Text>
            </VStack>
            <VStack gap={3}>
              {DEVELOPER_CAPABILITIES.map((capability) => (
                <CapabilityRow key={capability}>{capability}</CapabilityRow>
              ))}
            </VStack>
            <HStack>
              <Link href="/challenges" type="body" weight="semibold">
                Explore challenges
              </Link>
            </HStack>
          </VStack>
        </Grid>
      </VStack>
    </Section>
  );
}

const VERIFICATION_PILLARS = [
  {
    title: "Acceptance criteria",
    icon: ClipboardDocumentCheckIcon,
    description:
      "Organisers define weighted criteria, with an optional test command, that a submission must meet.",
  },
  {
    title: "Sandbox run",
    icon: BeakerIcon,
    description:
      "Verification runs the criteria and records passed, failed and total checks, coverage and duration.",
  },
  {
    title: "Similarity check",
    icon: FingerPrintIcon,
    description:
      "Submissions are compared against others to surface overlap and flag matches for review.",
  },
  {
    title: "Expert rubric",
    icon: AcademicCapIcon,
    description:
      "Experts score submissions against a rubric; weighted scores feed the leaderboard and decide winners.",
  },
] as const;

function VerificationPillars() {
  return (
    <Section variant="muted" paddingInline={6} paddingBlock={8}>
      <VStack gap={8}>
        <VStack gap={2} maxWidth={640}>
          <Heading level={2}>What gets checked</Heading>
          <Text type="body" color="secondary">
            A submission is scored on published criteria, a sandbox run, a
            similarity report and an expert rubric.
          </Text>
        </VStack>
        <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
          {VERIFICATION_PILLARS.map((pillar) => (
            <VStack key={pillar.title} gap={3}>
              <Divider />
              <HStack gap={2} vAlign="center">
                <Icon icon={pillar.icon} size="md" color="secondary" />
                <Heading level={3}>{pillar.title}</Heading>
              </HStack>
              <Text type="body" color="secondary">
                {pillar.description}
              </Text>
            </VStack>
          ))}
        </Grid>
      </VStack>
    </Section>
  );
}

const LEADERBOARD_COLUMNS: TableColumn<RankingEntry>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (entry) => (
      <Text hasTabularNumbers>{entry.rank ?? "—"}</Text>
    ),
  },
  {
    key: "displayName",
    header: "Developer",
    renderCell: (entry) => entry.displayName ?? "—",
  },
  {
    key: "score",
    header: "Score",
    align: "end",
    renderCell: (entry) => (
      <Text hasTabularNumbers>{entry.score ?? "—"}</Text>
    ),
  },
];

function LeaderboardTeaser() {
  const state = useAsyncData(() => reputationApi.rankings(), []);

  return (
    <StateView
      state={state}
      onRetry={state.reload}
      emptyTitle="No ranked developers yet"
      emptyDescription="Rankings appear after challenges are judged and reputation events are recorded."
      skeletonRows={5}
      render={(entries) => {
        const rows = Array.isArray(entries) ? entries.slice(0, 5) : [];
        if (rows.length === 0) {
          return (
            <VStack gap={1}>
              <Text type="body" weight="semibold">
                No ranked developers yet
              </Text>
              <Text type="supporting" color="secondary">
                Rankings appear after challenges are judged and reputation events are recorded.
              </Text>
            </VStack>
          );
        }
        return (
          <DataTable
            data={rows}
            columns={LEADERBOARD_COLUMNS}
            idKey={(entry) =>
              entry.developerId ?? `${entry.rank ?? "r"}-${entry.displayName ?? "d"}`
            }
          />
        );
      }}
    />
  );
}

function LeaderboardSection() {
  return (
    <Section paddingInline={6} paddingBlock={8}>
      <Grid columns={{ minWidth: 320, max: 2 }} gap={8}>
        <VStack gap={4} maxWidth={440}>
          <Heading level={2} textWrap="balance">
            Reputation you can point to
          </Heading>
          <Text type="body" color="secondary">
            Passed submissions and wins record reputation events. Scores,
            badges and rankings are public on each developer profile.
          </Text>
          <HStack>
            <Button
              label="Full leaderboard"
              variant="secondary"
              href="/leaderboard"
            />
          </HStack>
        </VStack>
        <VStack gap={3}>
          <Text type="supporting" color="secondary" weight="semibold">
            Top 5 developers by reputation
          </Text>
          <LeaderboardTeaser />
        </VStack>
      </Grid>
    </Section>
  );
}

function FinalCta() {
  const { isAuthenticated, login } = useAuth();

  return (
    <Section variant="muted" paddingInline={6} paddingBlock={10}>
      <VStack gap={5} hAlign="center">
        <VStack gap={2} hAlign="center" maxWidth={560}>
          <Heading level={2} justify="center" textWrap="balance">
            Pick a challenge or publish one
          </Heading>
          <Text type="body" color="secondary" justify="center">
            Browse what is open now, or bring a problem with clear criteria and
            prizes.
          </Text>
        </VStack>
        <HStack gap={3} wrap="wrap" hAlign="center">
          <Button
            label="Browse challenges"
            variant="primary"
            size="lg"
            href="/challenges"
          />
          {isAuthenticated ? (
            <Button
              label="Create a challenge"
              variant="secondary"
              size="lg"
              href="/company/challenges/new"
            />
          ) : (
            <Button
              label="Sign in"
              variant="secondary"
              size="lg"
              clickAction={() => login()}
            />
          )}
        </HStack>
      </VStack>
    </Section>
  );
}

export function LandingPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: "smooth" });
  }, [hash]);

  return (
    <Layout
      height="auto"
      contentWidth={1400}
      content={
        <LayoutContent role="main" padding={0}>
          <VStack gap={0}>
            <Hero />
            <Section paddingInline={6} paddingBlock={8}>
              <VStack gap={6}>
                <SectionHeading
                  title="Featured challenges"
                  description="Open hackathons and bounties from the challenge catalogue."
                  actions={
                    <Button
                      label="View all challenges"
                      variant="secondary"
                      href="/challenges"
                    />
                  }
                />
                <FeaturedChallenges />
              </VStack>
            </Section>
            <HowItWorks />
            <AudienceSplit />
            <VerificationPillars />
            <LeaderboardSection />
            <FinalCta />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
