import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Card } from "@astryxdesign/core/Card";
import { Section } from "@astryxdesign/core/Section";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Text, Heading } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  TrophyIcon,
  CodeBracketIcon,
  ShieldCheckIcon,
  StarIcon,
} from "@heroicons/react/24/outline";
import { challengesApi, type Challenge, type Prize } from "../../api-clients/ms1-challenges";
import { reputationApi, type RankingEntry } from "../../api-clients/ms6-reputation";
import { useAsyncData } from "../../app/view-state";
import {
  DataTable,
  StateView,
  SectionHeading,
  StatusBadge,
  formatCurrency,
  formatDate,
} from "../../app/ui";

function StatBlock({ value, label }: { value: string; label: string }) {
  return (
    <VStack gap={0}>
      <Text type="large" weight="bold">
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
    const [challengePage, rankings] = await Promise.all([
      challengesApi.list({ size: 20 }),
      reputationApi.rankings(),
    ]);
    return { challengePage, rankings };
  }, []);

  return (
    <StateView
      state={state}
      onRetry={state.reload}
      skeletonRows={1}
      render={({ challengePage, rankings }) => {
        const topScore = rankings[0]?.score;
        return (
          <HStack gap={6} wrap="wrap">
            <StatBlock value={String(challengePage.totalElements)} label="Challenges" />
            <StatBlock value={String(rankings.length)} label="Ranked developers" />
            <StatBlock
              value={topScore === undefined ? "—" : String(topScore)}
              label="Top reputation score"
            />
          </HStack>
        );
      }}
    />
  );
}

function CollageTile({
  icon,
  title,
  description,
  variant,
}: {
  icon: typeof TrophyIcon;
  title: string;
  description: string;
  variant: "muted" | "default";
}) {
  return (
    <AspectRatio ratio={1}>
      <Card width="100%" height="100%" variant={variant} padding={4}>
        <VStack gap={2} hAlign="center" vAlign="center" height="100%">
          <Icon icon={icon} size="lg" color="accent" />
          <VStack gap={1} hAlign="center">
            <Heading level={3}>{title}</Heading>
            <Text type="supporting" color="secondary" justify="center">
              {description}
            </Text>
          </VStack>
        </VStack>
      </Card>
    </AspectRatio>
  );
}

function HeroCollage() {
  return (
    <Grid columns={2} gap={3}>
      <AspectRatio ratio={1 / 2}>
        <Card width="100%" height="100%" variant="muted" padding={6}>
          <VStack gap={3} hAlign="center" vAlign="center" height="100%">
            <Icon icon={TrophyIcon} size="lg" color="accent" />
            <VStack gap={1} hAlign="center">
              <Heading level={2}>Hackathons &amp; bounties</Heading>
              <Text type="body" color="secondary" justify="center">
                Real challenges from companies, judged on objective criteria.
              </Text>
            </VStack>
          </VStack>
        </Card>
      </AspectRatio>
      <VStack gap={3}>
        <CollageTile
          icon={CodeBracketIcon}
          title="Submit"
          description="Ship code from a repository and branch."
          variant="default"
        />
        <CollageTile
          icon={ShieldCheckIcon}
          title="Verify"
          description="Criteria run automatically in a sandbox."
          variant="muted"
        />
      </VStack>
    </Grid>
  );
}

type FeaturedChallenge = {
  challenge: Challenge;
  prizes: Prize[] | null;
};

function prizeSummary(prizes: Prize[] | null): string {
  if (prizes === null) return "Prize unavailable";
  if (prizes.length === 0) return "No prizes announced";
  const currency = prizes[0]?.currency ?? "EUR";
  const total = prizes.reduce((sum, prize) => sum + prize.amount, 0);
  return formatCurrency(total, currency);
}

function FeaturedChallengeCard({ item }: { item: FeaturedChallenge }) {
  const { challenge, prizes } = item;
  const href = challenge.id ? `/challenges/${challenge.id}` : "/challenges";

  return (
    <Card padding={0} height="100%">
      <Section variant="transparent" padding={4}>
        <VStack gap={3}>
          <HStack gap={2} vAlign="center" hAlign="between">
            <StatusBadge status={challenge.status} />
            <Text type="supporting" color="secondary">
              {formatDate(challenge.deadline)}
            </Text>
          </HStack>
          <Heading level={3}>
            <Link href={href}>{challenge.title}</Link>
          </Heading>
          <Text type="body" color="secondary" maxLines={2}>
            {challenge.description}
          </Text>
          {challenge.tags && challenge.tags.length > 0 ? (
            <HStack gap={1} wrap="wrap">
              {challenge.tags.slice(0, 4).map((tag) => (
                <Badge key={tag} label={tag} />
              ))}
            </HStack>
          ) : null}
          <Divider />
          <VStack gap={0}>
            <Text type="supporting" color="secondary">
              Prize pool
            </Text>
            <Text type="body" weight="semibold">
              {prizeSummary(prizes)}
            </Text>
          </VStack>
        </VStack>
      </Section>
    </Card>
  );
}

function FeaturedChallenges() {
  const state = useAsyncData<FeaturedChallenge[]>(async () => {
    const page = await challengesApi.list({ size: 6 });
    const items = page.content.slice(0, 6);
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
        <Grid columns={{ minWidth: 280, max: 3 }} gap={4}>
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
    title: "Discover & register",
    modules: "MS1 → MS2",
    description:
      "Companies publish a challenge with a deadline, tags and prizes. Developers register solo or with a team.",
  },
  {
    title: "Submit your work",
    modules: "MS3",
    description:
      "Connect a repository and branch; the submission service records the commit and tracks its status.",
  },
  {
    title: "Verify & evaluate",
    modules: "MS5 → MS4",
    description:
      "Acceptance criteria run in a sandbox, then experts score the submissions against rubrics.",
  },
  {
    title: "Earn reputation",
    modules: "MS6",
    description:
      "Wins and passed submissions feed the reputation score, badges and public rankings.",
  },
] as const;

function HowItWorks() {
  return (
    <Section variant="muted" padding={6}>
      <VStack gap={6}>
        <VStack gap={2}>
          <Heading level={2} id="how-it-works">
            How it works
          </Heading>
          <Text type="body" color="secondary">
            From publishing a challenge to ranking developers, every stage is handled
            by a dedicated service.
          </Text>
        </VStack>
        <Grid columns={{ minWidth: 220, max: 4 }} gap={4}>
          {HOW_IT_WORKS_STEPS.map((step, index) => (
            <Card key={step.modules} padding={4} height="100%">
              <VStack gap={2}>
                <Text type="label" color="accent">
                  {`Step ${index + 1}`}
                </Text>
                <Heading level={3}>{step.title}</Heading>
                <Text type="supporting" color="secondary">
                  {step.modules}
                </Text>
                <Text type="body">{step.description}</Text>
              </VStack>
            </Card>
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
      render={(entries) => (
        <DataTable
          data={entries.slice(0, 5)}
          columns={LEADERBOARD_COLUMNS}
          idKey={(entry) =>
            entry.developerId ?? `${entry.rank ?? "r"}-${entry.displayName ?? "d"}`
          }
        />
      )}
    />
  );
}

export function LandingPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [hash]);

  return (
    <Layout
      height="fill"
      contentWidth={1400}
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={10}>
            <Grid
              columns={{ minWidth: 360, max: 2, repeat: "fit" }}
              gap={8}
              align="center"
            >
              <VStack gap={6} vAlign="center">
                <VStack gap={3}>
                  <Text type="supporting" color="secondary" weight="semibold">
                    HACKATHONS &amp; BOUNTIES
                  </Text>
                  <Heading level={1}>
                    Ship real work. Earn real reputation.
                  </Heading>
                  <Text type="body" color="secondary">
                    Arène connects companies with developers through open
                    challenges: register, submit code, get verified against
                    objective acceptance criteria, and climb the reputation
                    leaderboard.
                  </Text>
                </VStack>
                <HStack gap={3} vAlign="center" wrap="wrap">
                  <Button
                    label="Explore challenges"
                    variant="primary"
                    href="/challenges"
                  />
                  <Button
                    label="Create a challenge"
                    variant="secondary"
                    href="/company/challenges/new"
                  />
                </HStack>
                <VStack gap={4}>
                  <Divider />
                  <HeroStats />
                </VStack>
              </VStack>

              <HeroCollage />
            </Grid>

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

            <HowItWorks />

            <VStack gap={6}>
              <SectionHeading
                title="Leaderboard"
                description="Top developers by reputation score."
                actions={
                  <Button
                    label="Full leaderboard"
                    variant="secondary"
                    href="/leaderboard"
                  />
                }
              />
              <LeaderboardTeaser />
            </VStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
