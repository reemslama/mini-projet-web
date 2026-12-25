import { useState } from "react";
import { useParams } from "react-router-dom";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Text, Heading } from "@astryxdesign/core/Text";
import { List, ListItem } from "@astryxdesign/core/List";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Divider } from "@astryxdesign/core/Divider";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  PageHeader,
  SectionHeading,
  StateView,
  DataTable,
  formatDate,
  formatDateTime,
} from "../../app/ui";
import { useAsyncData } from "../../app/view-state";
import {
  reputationApi,
  type Badge as ReputationBadge,
  type RankingEntry,
  type ReputationProfile,
} from "../../api-clients/ms6-reputation";

type ReputationData = {
  profile: ReputationProfile;
  badges: ReputationBadge[];
  rankings: RankingEntry[];
};

const RANKING_COLUMNS: TableColumn<RankingEntry>[] = [
  {
    key: "rank",
    header: "Rank",
    renderCell: (entry) => <Text>{entry.rank ?? "—"}</Text>,
  },
  {
    key: "developer",
    header: "Developer",
    renderCell: (entry) => {
      const label = entry.displayName ?? entry.developerId ?? "Unknown developer";
      return entry.developerId ? (
        <Link href={`/reputation/${entry.developerId}`}>{label}</Link>
      ) : (
        <Text>{label}</Text>
      );
    },
  },
  {
    key: "score",
    header: "Score",
    align: "end",
    renderCell: (entry) => <Text hasTabularNumbers>{entry.score ?? "—"}</Text>,
  },
];

function RankingsTable({ rows }: { rows: RankingEntry[] }) {
  return (
    <DataTable<RankingEntry>
      data={rows}
      columns={RANKING_COLUMNS}
      idKey={(entry) => `${entry.developerId ?? "row"}-${entry.rank ?? 0}`}
      emptyTitle="No rankings available"
    />
  );
}

function SkillRankings({ skill }: { skill: string }) {
  const state = useAsyncData<RankingEntry[]>(
    (_signal) => reputationApi.rankings({ skill }),
    [skill],
  );
  return (
    <StateView
      state={state}
      onRetry={state.reload}
      emptyTitle="No rankings for this skill"
      emptyDescription="No developer is ranked for the selected skill yet."
      render={(rows) => <RankingsTable rows={Array.isArray(rows) ? rows : []} />}
    />
  );
}

export function ReputationPage() {
  const params = useParams<{ id: string }>();
  const developerId = params.id ?? "";
  const [skill, setSkill] = useState<string | null>(null);

  const state = useAsyncData<ReputationData>(
    (_signal) => {
      if (!developerId) {
        return Promise.reject(new Error("No developer id was provided."));
      }
      return Promise.all([
        reputationApi.profile(developerId),
        reputationApi.badges(developerId),
        reputationApi.rankings(),
      ]).then(([profile, badges, rankings]) => ({ profile, badges, rankings }));
    },
    [developerId],
  );

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      header={
        <PageHeader
          title="Reputation"
          description="Scorecard, earned badges and skill rankings."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <StateView
            state={state}
            onRetry={state.reload}
            emptyTitle="No reputation data"
            emptyDescription="No reputation profile is available for this developer yet."
            skeletonRows={6}
            render={({ profile, badges, rankings }) => {
              const skills = profile.skills ?? [];
              const skillOptions = skills.map((item) => ({ value: item, label: item }));
              return (
                <VStack gap={8}>
                  <VStack gap={4}>
                    <SectionHeading
                      title="Scorecard"
                      description={`${profile.displayName ?? developerId} · Updated ${formatDateTime(profile.updatedAt)}`}
                    />
                    <Grid columns={{ minWidth: 220, max: 3, repeat: "fit" }} gap={3}>
                      <Card padding={4}>
                        <VStack gap={1}>
                          <Text type="label" color="secondary">
                            Reputation score
                          </Text>
                          <Heading level={2}>{profile.score ?? "—"}</Heading>
                        </VStack>
                      </Card>
                      <Card padding={4}>
                        <VStack gap={1}>
                          <Text type="label" color="secondary">
                            Challenges won
                          </Text>
                          <Heading level={2}>{profile.challengesWon ?? "—"}</Heading>
                        </VStack>
                      </Card>
                      <Card padding={4}>
                        <VStack gap={1}>
                          <Text type="label" color="secondary">
                            Submissions passed
                          </Text>
                          <Heading level={2}>{profile.submissionsPassed ?? "—"}</Heading>
                        </VStack>
                      </Card>
                    </Grid>
                    <VStack gap={2}>
                      <SectionHeading title="Skills" level={3} />
                      {skills.length > 0 ? (
                        <List hasDividers density="compact">
                          {skills.map((item) => (
                            <ListItem key={item} label={item} />
                          ))}
                        </List>
                      ) : (
                        <Text type="supporting" color="secondary">
                          No skills recorded for this profile.
                        </Text>
                      )}
                    </VStack>
                  </VStack>

                  <Divider />

                  <VStack gap={4}>
                    <SectionHeading title="Badges" description="Badges awarded to this developer." />
                    {badges.length > 0 ? (
                      <List hasDividers density="balanced">
                        {badges.map((badge, index) => (
                          <ListItem
                            key={badge.id ?? badge.code ?? index}
                            label={badge.label ?? badge.code ?? "Badge"}
                            description={badge.code ? `Code: ${badge.code}` : undefined}
                            endContent={
                              <Text type="supporting" color="secondary">
                                {formatDate(badge.awardedAt)}
                              </Text>
                            }
                          />
                        ))}
                      </List>
                    ) : (
                      <EmptyState
                        title="No badges yet"
                        description="This developer has not been awarded any badges."
                        isCompact
                      />
                    )}
                  </VStack>

                  <Divider />

                  <VStack gap={4}>
                    <SectionHeading
                      title="Rankings"
                      description="Developers ranked by reputation score."
                      actions={
                        skillOptions.length > 0 ? (
                          <Selector
                            label="Filter by skill"
                            options={skillOptions}
                            value={skill}
                            onChange={setSkill}
                            hasClear
                            placeholder="All skills"
                            width={240}
                          />
                        ) : undefined
                      }
                    />
                    {skill ? (
                      <SkillRankings skill={skill} />
                    ) : (
                      <RankingsTable rows={rankings} />
                    )}
                  </VStack>
                </VStack>
              );
            }}
          />
        </LayoutContent>
      }
    />
  );
}
