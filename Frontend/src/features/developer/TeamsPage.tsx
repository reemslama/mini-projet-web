import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Section } from "@astryxdesign/core/Section";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import type { TableColumn } from "@astryxdesign/core/Table";
import {
  DataTable,
  PageHeader,
  SectionHeading,
  StateView,
  formatDate,
} from "../../app/ui";
import { useAsyncData } from "../../app/view-state";
import { useAuth } from "../../core/auth/auth";
import { participantsApi } from "../../api-clients/ms2-participants";
import type { Equipe, MembreEquipe, Utilisateur } from "../../api-clients/ms2-participants";

type MemberRow = MembreEquipe & { rowKey: string };

function userDisplayName(user?: Utilisateur): string {
  if (!user) return "—";
  if (user.nomComplet) return user.nomComplet;
  const joined = [user.prenom, user.nom].filter(Boolean).join(" ").trim();
  return joined || user.pseudo || "—";
}

function roleLabel(role?: string | null): string {
  if (role === "CHEF") return "Team lead";
  if (role === "MEMBRE") return "Member";
  return role ?? "—";
}

const memberColumns: TableColumn<MemberRow>[] = [
  {
    key: "member",
    header: "Member",
    renderCell: (member) => <Text type="body">{userDisplayName(member.utilisateur)}</Text>,
  },
  {
    key: "pseudo",
    header: "Username",
    renderCell: (member) => (
      <Text type="body" color="secondary">
        {member.utilisateur?.pseudo ?? "—"}
      </Text>
    ),
  },
  {
    key: "email",
    header: "Email",
    renderCell: (member) => (
      <Text type="body" color="secondary">
        {member.utilisateur?.email ?? "—"}
      </Text>
    ),
  },
  {
    key: "role",
    header: "Role",
    renderCell: (member) =>
      member.role ? (
        <Badge label={roleLabel(member.role)} variant={member.role === "CHEF" ? "info" : "neutral"} />
      ) : (
        <Text type="body" color="secondary">
          —
        </Text>
      ),
  },
  {
    key: "joined",
    header: "Joined",
    renderCell: (member) => (
      <Text type="supporting" color="secondary">
        {formatDate(member.dateAdhesion)}
      </Text>
    ),
  },
];

async function loadTeams(backendUserId: string): Promise<Equipe[]> {
  return participantsApi.userTeams(backendUserId);
}

export function TeamsPage() {
  const { user } = useAuth();
  const backendUserId =
    user?.backendUserId !== undefined && user?.backendUserId !== null
      ? String(user.backendUserId)
      : null;

  const state = useAsyncData<Equipe[] | null>(
    async () => (backendUserId ? loadTeams(backendUserId) : null),
    [backendUserId],
  );

  if (!backendUserId) {
    return (
      <Layout
        height="fill"
        contentWidth={1200}
        header={
          <PageHeader
            title="Teams"
            description="Teams you belong to and the members in each team."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <Banner
              status="warning"
              title="Profile not linked yet"
              description="Your account is signed in, but no participant profile is linked. Link your profile to load your teams."
              endContent={
                <Button label="Open profile" variant="secondary" size="sm" href="/profile" />
              }
            />
          </LayoutContent>
        }
      />
    );
  }

  return (
    <Layout
      height="fill"
      contentWidth={1200}
      header={
        <PageHeader
          title="Teams"
          description="Teams you belong to and the members in each team."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            <Banner
              status="info"
              title="Team creation is not available yet"
              description="You can view teams you already belong to here. Creating a team or inviting members is not available right now."
              endContent={<Button label="Browse challenges" variant="secondary" size="sm" href="/challenges" />}
            />

            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No teams yet"
              emptyDescription="You are not a member of any team yet. Team creation and invitations are not available right now, so there is nothing to do here for now."
              emptyActions={<Button label="Browse challenges" variant="primary" href="/challenges" />}
              skeletonRows={5}
              render={(teams) => {
                if (!teams) return null;
                return (
                <VStack gap={6}>
                  {teams.map((team, teamIndex) => {
                    const members = team.membres ?? [];
                    const memberRows: MemberRow[] = members.map((member, memberIndex) => ({
                      ...member,
                      rowKey:
                        member.id ??
                        `${team.id ?? team.nom ?? `team-${teamIndex}`}-member-${memberIndex}`,
                    }));

                    return (
                      <Section key={team.id ?? `team-${teamIndex}`} padding={4}>
                        <VStack gap={4}>
                          <SectionHeading
                            title={team.nom ?? "Unnamed team"}
                            description={team.description}
                            level={2}
                            actions={
                              <Badge
                                label={`${members.length} ${members.length === 1 ? "member" : "members"}`}
                                variant="neutral"
                              />
                            }
                          />
                          <MetadataList columns={3}>
                            <MetadataListItem label="Team lead">
                              {team.chef ? userDisplayName(team.chef) : "—"}
                            </MetadataListItem>
                            <MetadataListItem label="Max size">
                              {team.tailleMax ?? "—"}
                            </MetadataListItem>
                            <MetadataListItem label="Created">
                              {formatDate(team.dateCreation)}
                            </MetadataListItem>
                          </MetadataList>
                          {memberRows.length > 0 ? (
                            <DataTable
                              data={memberRows}
                              columns={memberColumns}
                              idKey={(member) => member.rowKey}
                              emptyTitle="No members listed"
                            />
                          ) : (
                            <EmptyState
                              title="No members listed"
                              description="MS2 did not return any member records for this team."
                              isCompact
                            />
                          )}
                        </VStack>
                      </Section>
                    );
                  })}
                </VStack>
                );
              }}
            />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
