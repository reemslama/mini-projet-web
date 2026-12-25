import { useEffect, useState } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { List, ListItem } from "@astryxdesign/core/List";
import { Divider } from "@astryxdesign/core/Divider";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useToast } from "@astryxdesign/core/Toast";
import { PageHeader, SectionHeading, StateView } from "../../app/ui";
import { useAction, useAsyncData } from "../../app/view-state";
import { useAuth } from "../../core/auth/auth";
import {
  participantsApi,
  type Niveau,
  type Utilisateur,
  type UtilisateurCreate,
} from "../../api-clients/ms2-participants";

const NIVEAU_OPTIONS = [
  { value: "DEBUTANT", label: "Beginner" },
  { value: "JUNIOR", label: "Junior" },
  { value: "INTERMEDIAIRE", label: "Intermediate" },
  { value: "SENIOR", label: "Senior" },
  { value: "EXPERT", label: "Expert" },
];

function parseSkills(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function roleLabel(role: string): string {
  const labels: Record<string, string> = {
    DEVELOPER: "Developer",
    COMPANY: "Company",
    ADMIN: "Admin",
    EXPERT: "Expert",
  };
  if (labels[role]) return labels[role];
  const normalized = role.replaceAll("_", " ").toLowerCase();
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function ParticipantForm({
  participant,
  userId,
  onSaved,
}: {
  participant: Utilisateur;
  userId: string;
  onSaved: () => void;
}) {
  const showToast = useToast();
  const { isPending, error, run } = useAction();

  const [prenom, setPrenom] = useState(participant.prenom ?? "");
  const [nom, setNom] = useState(participant.nom ?? "");
  const [email, setEmail] = useState(participant.email ?? "");
  const [pseudo, setPseudo] = useState(participant.pseudo ?? "");
  const [githubUsername, setGithubUsername] = useState(participant.githubUsername ?? "");
  const [bio, setBio] = useState(participant.bio ?? "");
  const [niveau, setNiveau] = useState<string | null>(participant.niveau ?? null);
  const [competencesText, setCompetencesText] = useState(
    (participant.competences ?? []).join(", "),
  );

  useEffect(() => {
    setPrenom(participant.prenom ?? "");
    setNom(participant.nom ?? "");
    setEmail(participant.email ?? "");
    setPseudo(participant.pseudo ?? "");
    setGithubUsername(participant.githubUsername ?? "");
    setBio(participant.bio ?? "");
    setNiveau(participant.niveau ?? null);
    setCompetencesText((participant.competences ?? []).join(", "));
  }, [participant]);

  const handleSave = async () => {
    const body: UtilisateurCreate = {
      prenom: prenom.trim(),
      nom: nom.trim(),
      email: email.trim(),
      pseudo: pseudo.trim(),
      githubUsername: githubUsername.trim() || undefined,
      telephone: participant.telephone,
      pays: participant.pays,
      ville: participant.ville,
      bio: bio.trim() || undefined,
      niveau: (niveau as Niveau | null) ?? undefined,
      competences: parseSkills(competencesText),
      disponible: participant.disponible,
    };
    await run(async () => {
      await participantsApi.updateUser(userId, body);
      showToast({ body: "Profile saved.", uniqueID: "profile-save" });
      onSaved();
    });
  };

  return (
    <VStack gap={4}>
      {error ? (
        <Banner status="error" title="Could not save profile" description={error} />
      ) : null}
      <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
        <TextInput label="First name" value={prenom} onChange={setPrenom} isRequired />
        <TextInput label="Last name" value={nom} onChange={setNom} isRequired />
        <TextInput
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          isRequired
        />
        <TextInput label="Username" value={pseudo} onChange={setPseudo} isRequired />
        <TextInput
          label="GitHub username"
          value={githubUsername}
          onChange={setGithubUsername}
          isOptional
        />
        <Selector
          label="Level"
          options={NIVEAU_OPTIONS}
          value={niveau}
          onChange={setNiveau}
          hasClear
          placeholder="Select level"
          isOptional
        />
      </Grid>
      <TextArea label="Bio" value={bio} onChange={setBio} isOptional />
      <TextInput
        label="Skills"
        description="Separate skills with commas."
        value={competencesText}
        onChange={setCompetencesText}
        isOptional
      />
      <HStack gap={3} vAlign="center">
        <Button
          label="Save changes"
          variant="primary"
          isLoading={isPending}
          clickAction={handleSave}
        />
      </HStack>
    </VStack>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const backendId =
    user?.backendUserId !== undefined && user?.backendUserId !== null
      ? String(user.backendUserId)
      : null;

  const participantState = useAsyncData<Utilisateur | null>(
    (_signal) => (backendId ? participantsApi.getUser(backendId) : Promise.resolve(null)),
    [backendId],
  );

  if (!user) {
    return (
      <Layout
        height="auto"
        contentWidth={1200}
        header={<PageHeader title="Profile" description="Your account and participant details." />}
        content={
          <LayoutContent role="main" padding={6}>
            <EmptyState
              title="You’re not signed in"
              description="Sign in to view and manage your profile."
              actions={<Button label="Go to home" variant="secondary" href="/" />}
            />
          </LayoutContent>
        }
      />
    );
  }

  return (
    <Layout
      height="auto"
      contentWidth={1200}
      header={
        <PageHeader
          title="Profile"
          description="Manage your developer identity and the information shown for your participation."
          actions={
            backendId ? (
              <Button
                label="View reputation"
                variant="secondary"
                href={`/reputation/${backendId}`}
              />
            ) : undefined
          }
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            <Grid columns={{ minWidth: 320, max: 2 }} gap={10}>
              <VStack gap={1}>
                <SectionHeading
                  title="Account"
                  description="Your signed-in account details."
                />
              </VStack>
              <VStack gap={4}>
                <List hasDividers density="balanced">
                  <ListItem label={user.name} description="Display name" />
                  <ListItem
                    label={user.email ?? "No email provided"}
                    description="Email address"
                  />
                  <ListItem
                    label={
                      user.roles.length > 0
                        ? user.roles.map(roleLabel).join(", ")
                        : "No roles assigned"
                    }
                    description="Roles"
                  />
                </List>
              </VStack>
            </Grid>

            <Divider />

            {backendId ? (
              <Grid columns={{ minWidth: 320, max: 2 }} gap={10}>
                <VStack gap={1}>
                  <SectionHeading
                    title="Profile details"
                    description="Edit the information used across your challenges and reputation."
                  />
                </VStack>
                <VStack gap={4}>
                  <StateView
                    state={participantState}
                    onRetry={participantState.reload}
                    emptyTitle="Participant record not available"
                    emptyDescription="The linked participant record could not be loaded."
                    skeletonRows={5}
                    render={(participant) =>
                      participant ? (
                        <ParticipantForm
                          participant={participant}
                          userId={backendId}
                          onSaved={participantState.reload}
                        />
                      ) : null
                    }
                  />
                </VStack>
              </Grid>
            ) : (
              <Banner
                status="warning"
                title="Profile not linked yet"
                description="Your account is signed in, but no participant profile is linked yet. Profile details will appear here once your account is linked."
              />
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
