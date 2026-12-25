import {
  Layout,
  LayoutContent,
  LayoutPanel,
} from "@astryxdesign/core/Layout";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { List, ListItem } from "@astryxdesign/core/List";
import { Link } from "@astryxdesign/core/Link";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Divider } from "@astryxdesign/core/Divider";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  PageHeader,
  SectionHeading,
  StateView,
  DataTable,
  StatusBadge,
  formatDate,
} from "../../app/ui";
import { useAsyncData } from "../../app/view-state";
import {
  challengesApi,
  type Challenge,
  type ChallengePage,
  type ChallengeStatus,
} from "../../api-clients/ms1-challenges";
import {
  participantsApi,
  type Candidature,
  type Utilisateur,
} from "../../api-clients/ms2-participants";
import {
  reputationApi,
  type RankingEntry,
} from "../../api-clients/ms6-reputation";

const CHALLENGE_STATUSES: ChallengeStatus[] = [
  "DRAFT",
  "PUBLISHED",
  "IN_PROGRESS",
  "JUDGING",
  "CLOSED",
  "CANCELLED",
];

const CHALLENGE_COLUMNS: TableColumn<Challenge>[] = [
  {
    key: "title",
    header: "Challenge",
    renderCell: (challenge) => {
      const label = challenge.title ?? "Untitled challenge";
      return challenge.id ? (
        <Link href={`/challenges/${challenge.id}`}>{label}</Link>
      ) : (
        <Text>{label}</Text>
      );
    },
  },
  {
    key: "status",
    header: "Status",
    renderCell: (challenge) => <StatusBadge status={challenge.status} />,
  },
  {
    key: "enterprise",
    header: "Enterprise ID",
    renderCell: (challenge) => <Text>{challenge.enterpriseId ?? "—"}</Text>,
  },
  {
    key: "deadline",
    header: "Deadline",
    renderCell: (challenge) => <Text>{formatDate(challenge.deadline)}</Text>,
  },
  {
    key: "tags",
    header: "Tags",
    renderCell: (challenge) => (
      <Text>{(challenge.tags ?? []).length > 0 ? (challenge.tags ?? []).join(", ") : "—"}</Text>
    ),
  },
];

const USER_COLUMNS: TableColumn<Utilisateur>[] = [
  {
    key: "name",
    header: "User",
    renderCell: (user) => (
      <Text>
        {user.nomComplet ?? ([user.prenom, user.nom].filter(Boolean).join(" ") || user.pseudo || "—")}
      </Text>
    ),
  },
  {
    key: "pseudo",
    header: "Username",
    renderCell: (user) => <Text>{user.pseudo ?? "—"}</Text>,
  },
  {
    key: "email",
    header: "Email",
    renderCell: (user) => <Text>{user.email ?? "—"}</Text>,
  },
  {
    key: "niveau",
    header: "Level",
    renderCell: (user) => <Text>{user.niveau ?? "—"}</Text>,
  },
  {
    key: "statut",
    header: "Status",
    renderCell: (user) => <StatusBadge status={user.statut} />,
  },
  {
    key: "inscription",
    header: "Registered",
    renderCell: (user) => <Text>{formatDate(user.dateInscription)}</Text>,
  },
];

const APPLICATION_COLUMNS: TableColumn<Candidature>[] = [
  {
    key: "applicant",
    header: "Applicant",
    renderCell: (application) => (
      <Text>{application.deposantNomComplet ?? application.deposantId ?? "—"}</Text>
    ),
  },
  {
    key: "challenge",
    header: "Challenge",
    renderCell: (application) =>
      application.challengeId ? (
        <Link href={`/challenges/${application.challengeId}`}>{application.challengeId}</Link>
      ) : (
        <Text>—</Text>
      ),
  },
  {
    key: "type",
    header: "Type",
    renderCell: (application) => <Text>{application.type ?? "—"}</Text>,
  },
  {
    key: "status",
    header: "Status",
    renderCell: (application) => <StatusBadge status={application.statut} />,
  },
  {
    key: "date",
    header: "Applied",
    renderCell: (application) => <Text>{formatDate(application.dateCandidature)}</Text>,
  },
];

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

export function AdminPage() {
  const challengesState = useAsyncData<ChallengePage>(
    (_signal) => challengesApi.list({ size: 50 }),
    [],
  );
  const usersState = useAsyncData<Utilisateur[]>(
    (_signal) => participantsApi.listUsers(),
    [],
  );
  const applicationsState = useAsyncData<Candidature[]>(
    (_signal) => participantsApi.listApplications(),
    [],
  );
  const rankingsState = useAsyncData<RankingEntry[]>(
    (_signal) => reputationApi.rankings(),
    [],
  );

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      header={
        <PageHeader
          title="Administration"
          description="Live platform records from the challenges, participants and reputation services."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={8}>
            <Banner
              status="warning"
              title="MS7 enterprises and disputes are not implemented"
              description="Enterprise and dispute management are specified in the API contract, but the backend does not implement them yet. No moderation or dispute records are shown because none exist to load."
            />

            <VStack gap={4}>
              <SectionHeading
                title="Challenges"
                description="Up to 50 challenges from the challenges service."
              />
              <StateView
                state={challengesState}
                onRetry={challengesState.reload}
                emptyTitle="No challenges found"
                emptyDescription="The challenges service returned no records."
                skeletonRows={4}
                render={(page) => (
                  <DataTable<Challenge>
                    data={page.content}
                    columns={CHALLENGE_COLUMNS}
                    idKey={(challenge) =>
                      challenge.id ?? `${challenge.title ?? "challenge"}-${challenge.deadline ?? ""}`
                    }
                    emptyTitle="No challenges found"
                  />
                )}
              />
            </VStack>

            <Divider />

            <VStack gap={4}>
              <SectionHeading
                title="Users"
                description="Participant accounts from the participants service."
              />
              <StateView
                state={usersState}
                onRetry={usersState.reload}
                emptyTitle="No users found"
                emptyDescription="The participants service returned no user records."
                skeletonRows={4}
                render={(users) => (
                  <DataTable<Utilisateur>
                    data={users}
                    columns={USER_COLUMNS}
                    idKey={(user) => user.id ?? user.email ?? `${user.prenom}-${user.nom}`}
                    emptyTitle="No users found"
                  />
                )}
              />
            </VStack>

            <Divider />

            <VStack gap={4}>
              <SectionHeading
                title="Applications"
                description="Challenge applications from the participants service."
              />
              <StateView
                state={applicationsState}
                onRetry={applicationsState.reload}
                emptyTitle="No applications found"
                emptyDescription="The participants service returned no applications."
                skeletonRows={4}
                render={(applications) => (
                  <DataTable<Candidature>
                    data={applications}
                    columns={APPLICATION_COLUMNS}
                    idKey={(application) =>
                      application.id ??
                      `${application.deposantId ?? "applicant"}-${application.challengeId ?? "challenge"}-${application.dateCandidature ?? ""}`
                    }
                    emptyTitle="No applications found"
                  />
                )}
              />
            </VStack>

            <Divider />

            <VStack gap={4}>
              <SectionHeading
                title="Reputation rankings"
                description="Global developer rankings from the reputation service."
              />
              <StateView
                state={rankingsState}
                onRetry={rankingsState.reload}
                emptyTitle="No rankings found"
                emptyDescription="The reputation service returned no ranking entries."
                skeletonRows={4}
                render={(rankings) => (
                  <DataTable<RankingEntry>
                    data={Array.isArray(rankings) ? rankings : []}
                    columns={RANKING_COLUMNS}
                    idKey={(entry) => `${entry.developerId ?? "row"}-${entry.rank ?? 0}`}
                    emptyTitle="No rankings found"
                  />
                )}
              />
            </VStack>
          </VStack>
        </LayoutContent>
      }
      end={
        <LayoutPanel width={400} padding={6} hasDivider>
          <VStack gap={4}>
            <SectionHeading
              title="Challenge status counts"
              description="Counts across the loaded challenge records."
            />
            <StateView
              state={challengesState}
              onRetry={challengesState.reload}
              emptyTitle="No challenge counts"
              emptyDescription="No challenges are available to count."
              skeletonRows={3}
              render={(page) => {
                const counts = CHALLENGE_STATUSES.map((status) => ({
                  status,
                  count: page.content.filter((challenge) => challenge.status === status).length,
                }));
                return (
                  <List hasDividers density="balanced">
                    {counts.map((item) => (
                      <ListItem
                        key={item.status}
                        label={item.status}
                        endContent={<Badge label={String(item.count)} variant="neutral" />}
                      />
                    ))}
                    <ListItem
                      label="TOTAL"
                      endContent={
                        <Badge label={String(page.content.length)} variant="info" />
                      }
                    />
                  </List>
                );
              }}
            />
            <Text type="supporting" color="secondary">
              Counts reflect the loaded challenge records only.
            </Text>
          </VStack>
        </LayoutPanel>
      }
    />
  );
}
