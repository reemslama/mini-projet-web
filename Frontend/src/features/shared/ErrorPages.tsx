import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { HStack } from "@astryxdesign/core/Stack";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";

export function ForbiddenPage() {
  return (
    <Layout
      height="auto"
      content={
        <LayoutContent role="main" padding={6}>
          <EmptyState
            title="Access restricted"
            description="Your account does not have the role required to view this page. Access requires one of the roles configured for this area (DEVELOPER, COMPANY, EXPERT, or ADMIN)."
            actions={
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Button label="Browse challenges" variant="primary" href="/challenges" />
                <Button label="Back to home" variant="secondary" href="/" />
              </HStack>
            }
          />
        </LayoutContent>
      }
    />
  );
}

export function ServerErrorPage() {
  return (
    <Layout
      height="auto"
      content={
        <LayoutContent role="main" padding={6}>
          <EmptyState
            title="Something went wrong"
            description="An unexpected error occurred. Try reloading the page, or return to the home page if the problem continues."
            actions={
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Button
                  label="Retry"
                  variant="primary"
                  onClick={() => window.location.reload()}
                />
                <Button label="Back to home" variant="secondary" href="/" />
              </HStack>
            }
          />
        </LayoutContent>
      }
    />
  );
}

export function NotFoundPage() {
  return (
    <Layout
      height="auto"
      content={
        <LayoutContent role="main" padding={6}>
          <EmptyState
            title="Page not found"
            description="The page you are looking for does not exist or may have moved."
            actions={
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Button label="Go to home" variant="primary" href="/" />
                <Button label="Browse challenges" variant="secondary" href="/challenges" />
              </HStack>
            }
          />
        </LayoutContent>
      }
    />
  );
}
