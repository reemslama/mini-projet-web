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

const memberColumns: TableColumn<MemberRow>[] = [
  {
    key: "member",
    header: "Member",
    renderCell: (member) => <Text type="body">{userDisplayName(member.utilisateur)}</Text>,
  },
  {
    key: "pseudo",
    header: "Pseudo",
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
        <Badge label={member.role} variant={member.role === "CHEF" ? "info" : "neutral"} />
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
            description="Teams you belong to, grouped with their members."
          />
        }
        content={
          <LayoutContent role="main" padding={6}>
            <Banner
              status="warning"
              title="Identity not linked to MS2"
              description="Your signed-in account is not linked to an MS2 participant record, so your teams cannot be loaded. Open your profile to check the link."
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
          description="Teams you belong to, grouped with their members."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            <Banner
              status="info"
              title="Team creation is not available in MS2"
              description="The current MS2 participants API only returns the teams a user already belongs to. Creating a team or inviting members is not supported yet, so no create action is offered here."
            />

            <StateView
              state={state}
              onRetry={state.reload}
              emptyTitle="No teams yet"
              emptyDescription="You are not a member of any team returned by MS2. Creating and inviting teams is not available in the current MS2 API."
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
