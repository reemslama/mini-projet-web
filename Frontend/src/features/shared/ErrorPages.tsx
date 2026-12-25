import type { ReactNode } from "react";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";

function ErrorShell({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions: ReactNode;
}) {
  return (
    <Layout
      height="auto"
      contentWidth={960}
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={4} maxWidth={640}>
            <Text type="label" color="secondary" weight="semibold">
              Arène
            </Text>
            <EmptyState title={title} description={description} actions={actions} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}

export function ForbiddenPage() {
  return (
    <ErrorShell
      title="Access restricted"
      description="Your account doesn’t have permission to view this page. If you think this is a mistake, sign in with the right account or return to a public page."
      actions={
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Button label="Browse challenges" variant="primary" href="/challenges" />
          <Button label="Go to home" variant="secondary" href="/" />
        </HStack>
      }
    />
  );
}

export function ServerErrorPage() {
  return (
    <ErrorShell
      title="Something went wrong"
      description="We couldn’t load this page right now. Try again, or go back home while we sort it out."
      actions={
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Button
            label="Try again"
            variant="primary"
            clickAction={() => window.location.reload()}
          />
          <Button label="Go to home" variant="secondary" href="/" />
        </HStack>
      }
    />
  );
}

export function NotFoundPage() {
  return (
    <ErrorShell
      title="Page not found"
      description="This page doesn’t exist or may have moved. You can head home or browse open challenges."
      actions={
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Button label="Go to home" variant="primary" href="/" />
          <Button label="Browse challenges" variant="secondary" href="/challenges" />
        </HStack>
      }
    />
  );
}
