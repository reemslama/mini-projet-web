import { Layout, LayoutContent, VStack, Heading, Text, Card, Badge, Divider, Banner, Grid, HStack } from "../../app/ui";
import { PageHeader, SectionHeading } from "../../app/ui";

const TOOLS = [
  { name: "list_challenges", desc: "Lister les défis disponibles et leurs métadonnées." },
  { name: "get_challenge", desc: "Récupérer le brief, critères et contexte d’un défi." },
  { name: "get_submission", desc: "Consulter une soumission et son statut." },
  { name: "get_verification", desc: "Lire le résultat de vérification / évaluation." },
  { name: "get_reputation", desc: "Consulter le profil de réputation d’un développeur." },
  { name: "trigger_verification", desc: "Déclencher une vérification (selon les droits du rôle)." },
];

const USE_CASES = [
  { title: "Choisir un défi depuis ton IDE", body: "Demande à ton agent de lister les défis ouverts et de résumer le brief qui correspond à tes compétences." },
  { title: "Soumettre avec contexte", body: "L’agent récupère les critères d’acceptation avant de préparer ton dépôt et ta soumission." },
  { title: "Suivre la vérification", body: "Consulte le statut de vérification et les retours sans quitter ton environnement de dev." },
  { title: "Piloter en tant qu’entreprise", body: "Un agent peut suivre les soumissions et l’état des défis publiés (accès selon rôle)." },
];

export function McpDocsPage() {
  return (
    <Layout
      height="auto"
      contentWidth={1100}
      header={
        <PageHeader
          title="Intégration MCP"
          description="Connecte Arène à un agent compatible MCP (Claude Code, Codex, OpenCode, Cursor…)."
        />
      }
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={8}>
            <Banner
              status="info"
              title="Documentation en cours (scaffold)"
              description="Le contenu final (endpoints, config exacte, exemples) sera complété après validation."
            />

            <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
              <VStack gap={3}>
                <SectionHeading title="Aperçu" description="Ce que le serveur MCP Arène expose." />
                <Card>
                  <VStack gap={3}>
                    <Text type="body">
                      Le serveur <strong>Arène MCP (MS8)</strong> expose les capacités de la plateforme aux agents IA via le Model Context Protocol.
                      Les appels respectent l’authentification Keycloak et les droits par rôle.
                    </Text>
                    <Text type="supporting" color="secondary">
                      État : intégration en cours. Les noms d’outils ci-dessous sont indicatifs.
                    </Text>
                  </VStack>
                </Card>
              </VStack>

              <VStack gap={3}>
                <SectionHeading title="Configuration (scaffold)" description="Exemple à adapter." />
                <Card>
                  <VStack gap={2}>
                    <pre style={{ whiteSpace: "pre-wrap", margin: 0, fontSize: 12, lineHeight: 1.5 }}>
{`{
  "mcpServers": {
    "arene": {
      "url": "http://localhost:8080/ms8/mcp",
      "headers": {
        "Authorization": "Bearer <TOKEN_KEYCLOAK>"
      }
    }
  }
}`}
                    </pre>
                    <Text type="supporting" color="secondary">
                      Ne commite jamais de jeton. Utilise une variable d’environnement ou le flux d’auth de ton agent.
                    </Text>
                  </VStack>
                </Card>
              </VStack>
            </Grid>

            <Divider />

            <VStack gap={4}>
              <SectionHeading title="Outils prévus" description="Capacités exposées aux agents (indicatif)." />
              <Grid columns={{ minWidth: 260, max: 3 }} gap={4}>
                {TOOLS.map((tool) => (
                  <Card key={tool.name}>
                    <VStack gap={2}>
                      <HStack gap={2} vAlign="center">
                        <Badge label="tool" variant="neutral" />
                      </HStack>
                      <Heading level={4}>{tool.name}</Heading>
                      <Text type="supporting" color="secondary">{tool.desc}</Text>
                    </VStack>
                  </Card>
                ))}
              </Grid>
            </VStack>

            <Divider />

            <VStack gap={4}>
              <SectionHeading title="Cas d’usage" description="Comment l’utiliser en pratique." />
              <Grid columns={{ minWidth: 260, max: 2 }} gap={4}>
                {USE_CASES.map((item) => (
                  <Card key={item.title}>
                    <VStack gap={2}>
                      <Heading level={4}>{item.title}</Heading>
                      <Text type="supporting" color="secondary">{item.body}</Text>
                    </VStack>
                  </Card>
                ))}
              </Grid>
            </VStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
