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
        contentWidth={1440}
        header={<PageHeader title="Profile" description="Your account and participant details." />}
        content={
          <LayoutContent role="main" padding={6}>
            <EmptyState
              title="Not signed in"
              description="Sign in to view and edit your profile."
            />
          </LayoutContent>
        }
      />
    );
  }

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      header={
        <PageHeader
          title="Profile"
          description="Your Keycloak identity and linked participant record."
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
            <Grid columns={{ minWidth: 320, max: 3 }} gap={10}>
              <VStack gap={1}>
                <SectionHeading
                  title="Keycloak identity"
                  description="Details supplied by your authenticated Keycloak session."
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
                    label={user.roles.length > 0 ? user.roles.join(", ") : "No roles assigned"}
                    description="Roles"
                  />
                  <ListItem
                    label={backendId ?? "Not linked"}
                    description="MS2 participant ID"
                  />
                </List>
              </VStack>
            </Grid>

            <Divider />

            {backendId ? (
              <Grid columns={{ minWidth: 320, max: 3 }} gap={10}>
                <VStack gap={1}>
                  <SectionHeading
                    title="Participant profile"
                    description="Edit the MS2 participant record linked to your account."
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
                title="Identity not linked to a participant record"
                description="Your Keycloak account is not linked to an MS2 participant record, so there is no profile to load or edit. Ensure a participant record exists for your account before editing profile details."
              />
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
