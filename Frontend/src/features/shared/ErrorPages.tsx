import { useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";

function ErrorShell({ code, title, message, actions }: { code: string; title: string; message: string; actions: { label: string; onClick: () => void; variant?: "primary" | "secondary" | "ghost" }[] }) {
  return (
    <Stack minHeight="100vh" align="center" justify="center" padding={6}>
      <Card padding={6} maxWidth={560}>
        <Stack gap={4} align="center">
          <Text type="label" color="secondary">{code}</Text>
          <Heading level={2}>{title}</Heading>
          <Text type="body" color="secondary">{message}</Text>
          <Stack gap={2} align="center" wrap="wrap">
            {actions.map((a) => (
              <Button key={a.label} label={a.label} variant={a.variant ?? "secondary"} onClick={a.onClick} />
            ))}
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}

export function NotFoundPage() {
  const navigate = useNavigate();
  return <ErrorShell code="404" title="Page not found" message="The page you asked for doesn't exist or was moved." actions={[{ label: "Go home", onClick: () => navigate("/"), variant: "primary" }, { label: "Browse challenges", onClick: () => navigate("/challenges") }]} />;
}

export function ForbiddenPage() {
  const navigate = useNavigate();
  return <ErrorShell code="403" title="Access denied" message="You don't have permission to view this page." actions={[{ label: "Go home", onClick: () => navigate("/"), variant: "primary" }, { label: "Browse challenges", onClick: () => navigate("/challenges") }]} />;
}

export function ServerErrorPage() {
  const navigate = useNavigate();
  return <ErrorShell code="500" title="Something broke" message="An unexpected error happened. Try again." actions={[{ label: "Retry", onClick: () => window.location.reload(), variant: "primary" }, { label: "Go home", onClick: () => navigate("/") }]} />;
}
