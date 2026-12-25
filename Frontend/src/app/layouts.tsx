/**
 * Application shells built from the Astryx `shell-top-nav` and `shell-nav` frames.
 * Public routes get a TopNav; authenticated routes add a role-filtered SideNav.
 */

import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { AppShell } from "@astryxdesign/core/AppShell";
import { LinkProvider } from "@astryxdesign/core/Link";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { HStack } from "@astryxdesign/core/Stack";
import { useAuth } from "../core/auth/auth";
import type { AppRole } from "../core/models/arena.models";

/** Routes every Astryx link through React Router for client-side navigation. */
export const RouterLinkAdapter = forwardRef<
  HTMLAnchorElement,
  AnchorHTMLAttributes<HTMLAnchorElement>
>(function RouterLinkAdapter({ href, ...rest }, ref) {
  return <RouterLink ref={ref} to={href ?? "/"} {...rest} />;
});

export function AstryxLinkProvider({ children }: { children: ReactNode }) {
  return <LinkProvider component={RouterLinkAdapter}>{children}</LinkProvider>;
}

export function workspaceHome(roles: AppRole[]): string {
  if (roles.includes("ADMIN")) return "/admin";
  if (roles.includes("COMPANY")) return "/company";
  if (roles.includes("EXPERT")) return "/expert";
  if (roles.includes("DEVELOPER")) return "/dev";
  return "/profile";
}

function BrandHeading() {
  return (
    <TopNavHeading
      heading="Arène"
      headingHref="/"
      subheading="Hackathons & bounties"
    />
  );
}

function AccountActions() {
  const { isAuthenticated, user, login, logout } = useAuth();
  if (!isAuthenticated || !user) {
    return (
      <Button
        label="Sign in"
        variant="primary"
        size="sm"
        clickAction={() => login()}
      />
    );
  }
  return (
    <HStack gap={2} vAlign="center">
      <TopNavItem label={user.name} href="/profile" />
      <Button label="Sign out" variant="ghost" size="sm" clickAction={() => logout()} />
    </HStack>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { isAuthenticated, roles, login } = useAuth();

  return (
    <AppShell
      variant="section"
      height="auto"
      contentPadding={0}
      topNav={
        <TopNav
          label="Arène public navigation"
          heading={<BrandHeading />}
          startContent={
            <>
              <TopNavItem label="Challenges" href="/challenges" isSelected={pathname.startsWith("/challenges")} />
              <TopNavItem label="Leaderboard" href="/leaderboard" isSelected={pathname === "/leaderboard"} />
              <TopNavItem label="How it works" href="/#how-it-works" />
            </>
          }
          endContent={
            <HStack gap={2} vAlign="center">
              {isAuthenticated ? (
                <Button
                  label="Open workspace"
                  variant="primary"
                  size="sm"
                  href={workspaceHome(roles)}
                />
              ) : (
                <Button label="Sign in" variant="primary" size="sm" clickAction={() => login()} />
              )}
              <AccountActions />
            </HStack>
          }
        />
      }
    >
      {children}
    </AppShell>
  );
}

type NavEntry = { label: string; href: string; icon: string };

const DEVELOPER_ITEMS: NavEntry[] = [
  { label: "Overview", href: "/dev", icon: "home" },
  { label: "Registrations", href: "/dev/registrations", icon: "clipboard" },
  { label: "Teams", href: "/dev/teams", icon: "users" },
  { label: "New submission", href: "/dev/submissions/new", icon: "code" },
];

const COMPANY_ITEMS: NavEntry[] = [
  { label: "Overview", href: "/company", icon: "home" },
  { label: "New challenge", href: "/company/challenges/new", icon: "plus" },
  { label: "Monitoring", href: "/company/monitoring", icon: "chart" },
];

const EXPERT_ITEMS: NavEntry[] = [
  { label: "Review queue", href: "/expert", icon: "clipboard" },
  { label: "Leaderboard", href: "/expert/leaderboard", icon: "trophy" },
];

const ADMIN_ITEMS: NavEntry[] = [{ label: "Administration", href: "/admin", icon: "shield" }];

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { isAuthenticated, user, roles, login, logout } = useAuth();

  const sections: { title: string; items: NavEntry[] }[] = [];
  if (roles.includes("DEVELOPER")) sections.push({ title: "Developer", items: DEVELOPER_ITEMS });
  if (roles.includes("COMPANY")) sections.push({ title: "Company", items: COMPANY_ITEMS });
  if (roles.includes("EXPERT")) sections.push({ title: "Expert", items: EXPERT_ITEMS });
  if (roles.includes("ADMIN")) sections.push({ title: "Admin", items: ADMIN_ITEMS });
  sections.push({
    title: "Account",
    items: [
      { label: "Profile", href: "/profile", icon: "user" },
      ...(user?.backendUserId
        ? [{ label: "Reputation", href: `/reputation/${user.backendUserId}`, icon: "star" }]
        : []),
    ],
  });

  return (
    <AppShell
      variant="section"
      height="auto"
      contentPadding={0}
      topNav={
        <TopNav
          label="Arène workspace navigation"
          heading={<BrandHeading />}
          startContent={
            <>
              <TopNavItem label="Challenges" href="/challenges" />
              <TopNavItem label="Leaderboard" href="/leaderboard" />
            </>
          }
          endContent={
            <HStack gap={2} vAlign="center">
              {isAuthenticated && user ? <Text type="supporting">{user.name}</Text> : null}
              {isAuthenticated ? (
                <Button label="Sign out" variant="ghost" size="sm" clickAction={() => logout()} />
              ) : (
                <Button label="Sign in" variant="primary" size="sm" clickAction={() => login()} />
              )}
            </HStack>
          }
        />
      }
      sideNav={
        <SideNav
          collapsible
          header={<SideNavHeading heading="Arène" headingHref={workspaceHome(roles)} />}
        >
          {sections.map((section) => (
            <SideNavSection key={section.title} title={section.title}>
              {section.items.map((item) => (
                <SideNavItem
                  key={item.href}
                  label={item.label}
                  href={item.href}
                  icon={item.icon}
                  isSelected={
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href ||
                        (item.href !== "/dev" &&
                          item.href !== "/company" &&
                          item.href !== "/expert" &&
                          pathname.startsWith(`${item.href}/`))
                  }
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }
    >
      {children}
    </AppShell>
  );
}
