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

const CHALLENGE_STATUS_LABELS: Record<ChallengeStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  IN_PROGRESS: "In progress",
  JUDGING: "Judging",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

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
    key: "deadline",
    header: "Deadline",
    renderCell: (challenge) => <Text>{formatDate(challenge.deadline)}</Text>,
  },
  {
    key: "tags",
    header: "Tags",
    renderCell: (challenge) => (
      <Text color={(challenge.tags ?? []).length > 0 ? undefined : "secondary"}>
        {(challenge.tags ?? []).length > 0 ? (challenge.tags ?? []).join(", ") : "No tags"}
      </Text>
    ),
  },
];

const USER_COLUMNS: TableColumn<Utilisateur>[] = [
  {
    key: "name",
    header: "User",
    renderCell: (user) => (
      <Text>
        {user.nomComplet ?? ([user.prenom, user.nom].filter(Boolean).join(" ") || user.pseudo || "Unknown user")}
      </Text>
    ),
  },
  {
    key: "pseudo",
    header: "Username",
    renderCell: (user) => <Text color={user.pseudo ? undefined : "secondary"}>{user.pseudo ?? "—"}</Text>,
  },
  {
    key: "email",
    header: "Email",
    renderCell: (user) => <Text color={user.email ? undefined : "secondary"}>{user.email ?? "—"}</Text>,
  },
  {
    key: "niveau",
    header: "Level",
    renderCell: (user) => <Text color={user.niveau ? undefined : "secondary"}>{user.niveau ?? "—"}</Text>,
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
      <Text>{application.deposantNomComplet ?? "Unknown applicant"}</Text>
    ),
  },
  {
    key: "challenge",
    header: "Challenge",
    renderCell: (application) =>
      application.challengeId ? (
        <Link href={`/challenges/${application.challengeId}`}>Open challenge</Link>
      ) : (
        <Text color="secondary">Unavailable</Text>
      ),
  },
  {
    key: "type",
    header: "Type",
    renderCell: (application) => <StatusBadge status={application.type} />,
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
    renderCell: (entry) => <Text hasTabularNumbers>{entry.rank ?? "—"}</Text>,
  },
  {
    key: "developer",
    header: "Developer",
    renderCell: (entry) => {
      const label = entry.displayName ?? "Unknown developer";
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
          description="Live platform records from challenges, participants, and reputation services."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={8}>
            <Banner
              status="warning"
              title="Enterprise and dispute management unavailable"
              description="Enterprise and dispute records are not available in this environment yet. This view shows only live records from available services."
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
              title="Record summary"
              description="Counts from the records loaded on this page."
              level={3}
            />
            <List hasDividers density="balanced">
              <ListItem
                label="Challenges loaded"
                endContent={
                  <Badge
                    label={challengesState.status === "ready" ? String(challengesState.data.content.length) : "—"}
                    variant="neutral"
                  />
                }
              />
              <ListItem
                label="Users loaded"
                endContent={
                  <Badge
                    label={usersState.status === "ready" ? String(usersState.data.length) : "—"}
                    variant="neutral"
                  />
                }
              />
              <ListItem
                label="Applications loaded"
                endContent={
                  <Badge
                    label={applicationsState.status === "ready" ? String(applicationsState.data.length) : "—"}
                    variant="neutral"
                  />
                }
              />
              <ListItem
                label="Rankings loaded"
                endContent={
                  <Badge
                    label={
                      rankingsState.status === "ready" && Array.isArray(rankingsState.data)
                        ? String(rankingsState.data.length)
                        : "—"
                    }
                    variant="neutral"
                  />
                }
              />
            </List>

            <Divider />

            <SectionHeading
              title="Challenge status counts"
              description="Status breakdown for loaded challenges."
              level={3}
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
                  label: CHALLENGE_STATUS_LABELS[status],
                  count: page.content.filter((challenge) => challenge.status === status).length,
                }));
                return (
                  <List hasDividers density="balanced">
                    {counts.map((item) => (
                      <ListItem
                        key={item.status}
                        label={item.label}
                        endContent={<Badge label={String(item.count)} variant="neutral" />}
                      />
                    ))}
                    <ListItem
                      label="Total"
                      endContent={
                        <Badge label={String(page.content.length)} variant="info" />
                      }
                    />
                  </List>
                );
              }}
            />
            <Text type="supporting" color="secondary">
              Counts reflect loaded records only, not a full platform total.
            </Text>
          </VStack>
        </LayoutPanel>
      }
    />
  );
}
