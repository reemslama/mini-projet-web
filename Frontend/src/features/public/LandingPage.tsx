import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { useAuth } from "../../core/auth/auth";

export function LandingPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  return (
    <Stack gap={8}>
      <Stack gap={4} paddingBlock={6}>
        <Badge label="Build. Compete. Get verified." variant="info" />
        <Heading level={1}>The arena where builders prove what they can ship.</Heading>
        <Text type="large" color="secondary">
          Arène hosts real challenges from companies, with frozen commits, automated verification, expert scoring, and a reputation you can trust.
        </Text>
        <Stack gap={2} align="center" wrap="wrap">
          <Button label="Browse challenges" variant="primary" onClick={() => navigate("/challenges")} />
          {!isAuthenticated ? (
            <Button label="Sign in to participate" variant="secondary" onClick={() => void login(window.location.href)} />
          ) : (
            <Button label="Go to my space" variant="secondary" onClick={() => navigate("/dev")} />
          )}
        </Stack>
      </Stack>

      <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
        <Card padding={5}>
          <Stack gap={2}>
            <Heading level={4}>Real challenges</Heading>
            <Text type="body" color="secondary">Companies publish problems with clear criteria, prizes, and deadlines.</Text>
          </Stack>
        </Card>
        <Card padding={5}>
          <Stack gap={2}>
            <Heading level={4}>Verified submissions</Heading>
            <Text type="body" color="secondary">Submit a frozen Git commit. Automated checks and similarity analysis keep it fair.</Text>
          </Stack>
        </Card>
        <Card padding={5}>
          <Stack gap={2}>
            <Heading level={4}>Earn reputation</Heading>
            <Text type="body" color="secondary">Expert scoring and leaderboards turn your work into visible, portable proof.</Text>
          </Stack>
        </Card>
      </Grid>

      <Card padding={5}>
        <Stack gap={3} align="center" justify="between" wrap="wrap">
          <Stack gap={1}>
            <Heading level={4}>Ready to compete?</Heading>
            <Text type="body" color="secondary">Pick a challenge and ship your best work.</Text>
          </Stack>
          <Button label="Explore challenges" variant="primary" onClick={() => navigate("/challenges")} />
        </Stack>
      </Card>
    </Stack>
  );
}
