/**
 * Astryx-native UI primitives shared by every Arène screen.
 * No raw divs, inline styles, raw hex/px, or Card-wrapped dense lists.
 */

import type { ReactNode } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { LayoutHeader } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import type { ViewState } from "./view-state";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <LayoutHeader hasDivider padding={6} label={title}>
      <HStack gap={4} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={1}>
            <Heading level={1}>{title}</Heading>
            {description ? <Text type="supporting" color="secondary">{description}</Text> : null}
          </VStack>
        </StackItem>
        {actions}
      </HStack>
    </LayoutHeader>
  );
}

export function SectionHeading({
  title,
  description,
  actions,
  level = 2,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  level?: 2 | 3 | 4;
}) {
  return (
    <HStack gap={4} vAlign="center" wrap="wrap">
      <StackItem size="fill">
        <VStack gap={1}>
          <Heading level={level}>{title}</Heading>
          {description ? <Text type="supporting" color="secondary">{description}</Text> : null}
        </VStack>
      </StackItem>
      {actions}
    </HStack>
  );
}

export function LoadingContent({ rows = 4 }: { rows?: number }) {
  return (
    <VStack gap={3}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={40} index={i} />
      ))}
    </VStack>
  );
}

export function ErrorNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Banner
      status="error"
      title="Could not load this content"
      description={message}
      endContent={
        onRetry ? (
          <Button label="Try again" variant="secondary" size="sm" clickAction={onRetry} />
        ) : undefined
      }
    />
  );
}

export function StateView<T>({
  state,
  render,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  emptyActions,
  onRetry,
  skeletonRows = 4,
}: {
  state: ViewState<T>;
  render: (data: T) => ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActions?: ReactNode;
  onRetry?: () => void;
  skeletonRows?: number;
}) {
  if (state.status === "loading") return <LoadingContent rows={skeletonRows} />;
  if (state.status === "error") {
    return <ErrorNotice message={state.error.message} onRetry={onRetry} />;
  }
  if (state.status === "empty") {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actions={emptyActions}
      />
    );
  }
  return <>{render(state.data)}</>;
}

export function DataTable<T>({
  data,
  columns,
  idKey,
  emptyTitle = "No matching records",
  hasHover = true,
}: {
  data: T[];
  columns: TableColumn<T & Record<string, unknown>>[];
  idKey: (keyof T & string) | ((item: T) => string | number);
  emptyTitle?: string;
  hasHover?: boolean;
}) {
  const rows = Array.isArray(data) ? data : [];
  return (
    <Table
      data={rows as unknown as Record<string, unknown>[]}
      columns={columns as unknown as TableColumn<Record<string, unknown>>[]}
      idKey={idKey as unknown as (keyof Record<string, unknown> & string) | ((item: Record<string, unknown>) => string | number)}
      hasHover={hasHover}
      emptyState={<EmptyState title={emptyTitle} isCompact />}
    />
  );
}

export function ConfirmAction({
  isOpen,
  title,
  description,
  actionLabel,
  onAction,
  onOpenChange,
  isActionLoading,
  actionVariant = "destructive",
}: {
  isOpen: boolean;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void | Promise<void>;
  onOpenChange: (isOpen: boolean) => void;
  isActionLoading?: boolean;
  actionVariant?: "destructive" | "primary" | "secondary";
}) {
  return (
    <AlertDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      actionLabel={actionLabel}
      onAction={onAction}
      actionVariant={actionVariant}
      isActionLoading={isActionLoading}
    />
  );
}

const STATUS_VARIANTS: Record<string, "neutral" | "info" | "success" | "warning" | "error"> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
  IN_PROGRESS: "info",
  JUDGING: "warning",
  CLOSED: "neutral",
  CANCELLED: "error",
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "error",
  WITHDRAWN: "neutral",
  SUBMITTED: "info",
  VERIFYING: "warning",
  PASSED: "success",
  QUEUED: "neutral",
  RUNNING: "info",
  COMPLETED: "success",
  FAIL: "error",
  FAILED: "error",
  PASS: "success",
  ERROR: "error",
  ACTIVE: "success",
  SUSPENDED: "error",
  EQUIPE: "info",
  SOLO: "info",
  VALIDEE: "success",
  REFUSEE: "error",
  EN_ATTENTE: "warning",
  GAGNANTE: "success",
  UNKNOWN: "neutral",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  IN_PROGRESS: "In progress",
  JUDGING: "Judging",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  SUBMITTED: "Submitted",
  VERIFYING: "Verifying",
  PASSED: "Passed",
  QUEUED: "Queued",
  RUNNING: "Running",
  COMPLETED: "Completed",
  FAIL: "Failed",
  FAILED: "Failed",
  PASS: "Passed",
  ERROR: "Error",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  EQUIPE: "Team",
  SOLO: "Solo",
  VALIDEE: "Validated",
  REFUSEE: "Refused",
  EN_ATTENTE: "Pending",
  GAGNANTE: "Winner",
  UNKNOWN: "Unknown",
};

function humanizeStatus(status: string): string {
  return STATUS_LABELS[status] ?? status.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusBadge({ status }: { status?: string | null }) {
  const raw = status && status.trim() ? status.trim() : "UNKNOWN";
  return <Badge label={humanizeStatus(raw)} variant={STATUS_VARIANTS[raw] ?? "neutral"} />;
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function formatCurrency(amount?: number | string | null, currency?: string | null): string {
  if (amount === undefined || amount === null) return "—";
  const numeric = typeof amount === "number" ? amount : Number(amount);
  if (Number.isNaN(numeric)) return String(amount);
  const code = currency || "TND";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: code, maximumFractionDigits: 0 }).format(numeric);
  } catch {
    return `${numeric} ${code}`;
  }
}
