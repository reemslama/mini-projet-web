import { Stack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: { label: string; onClick: () => void; variant?: "primary" | "secondary" | "ghost" };
}) {
  return (
    <Stack gap={2}>
      <Stack gap={3} align="center" justify="between" wrap="wrap">
        <Heading level={2}>{title}</Heading>
        {action ? (
          <Button label={action.label} variant={action.variant ?? "primary"} onClick={action.onClick} />
        ) : null}
      </Stack>
      {subtitle ? <Text type="large" color="secondary">{subtitle}</Text> : null}
    </Stack>
  );
}

export function Stat({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "info" | "success" | "warning" | "error" }) {
  return (
    <Card padding={4}>
      <Stack gap={2}>
        <Text type="supporting" color="secondary">{label}</Text>
        <Stack gap={2} align="center">
          <Heading level={3}>{value}</Heading>
          {tone !== "neutral" ? <Badge label={tone} variant={tone} /> : null}
        </Stack>
      </Stack>
    </Card>
  );
}

export function Empty({ title, message, actionLabel, onAction }: { title: string; message: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <Card padding={6}>
      <Stack gap={3} align="center">
        <Heading level={4}>{title}</Heading>
        <Text type="body" color="secondary">{message}</Text>
        {actionLabel && onAction ? <Button label={actionLabel} variant="secondary" onClick={onAction} /> : null}
      </Stack>
    </Card>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <Card padding={6}>
      <Stack gap={2} align="center">
        <Text type="body" color="secondary">{label}</Text>
      </Stack>
    </Card>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card padding={6}>
      <Stack gap={3}>
        <Heading level={4}>Something went wrong</Heading>
        <Text type="body" color="secondary">{message}</Text>
        {onRetry ? <Button label="Retry" variant="secondary" onClick={onRetry} /> : null}
      </Stack>
    </Card>
  );
}

export function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatMoney(amount?: number, currency = "EUR") {
  if (amount == null) return "—";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}
