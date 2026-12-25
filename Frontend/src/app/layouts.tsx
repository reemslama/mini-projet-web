/**
 * Application shells built from the Astryx `shell-top-nav` and `shell-nav` frames.
 * Public routes get a TopNav; authenticated routes add a role-filtered SideNav.
 */

import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Link, LinkProvider } from "@astryxdesign/core/Link";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Divider } from "@astryxdesign/core/Divider";
import { Section } from "@astryxdesign/core/Section";
import { Selector } from "@astryxdesign/core/Selector";
import { useAuth } from "../core/auth/auth";
import type { AppRole } from "../core/models/arena.models";
import { useThemeMode } from "./theme-mode-context";
import { THEME_MODE_OPTIONS } from "./theme-mode";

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
      logo={<Avatar src="/arene-logo.svg" alt="Arène" name="Arène" size={32} shape="rounded" />}
      heading="Arène"
      headingHref="/"
      subheading="Real challenges. Verified code."
    />
  );
}

function ThemeModeControl() {
  const { mode, setMode } = useThemeMode();
  return (
    <Selector
      label="Color mode"
      isLabelHidden
      size="sm"
      value={mode}
      onChange={(value) => {
        if (value === "light" || value === "dark" || value === "system") setMode(value);
      }}
      options={THEME_MODE_OPTIONS}
    />
  );
}

function PublicFooter() {
  const { isAuthenticated, login } = useAuth();

  return (
    <Section
      variant="section"
      dividers={["top"]}
      paddingInline={6}
      paddingBlock={6}
    >
      <VStack gap={4}>
        <HStack gap={6} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={0}>
            <Text type="body" weight="bold">
              Arène
            </Text>
            <Text type="supporting" color="secondary">
              Real challenges. Verified code.
            </Text>
          </VStack>
          <HStack gap={4} vAlign="center" wrap="wrap">
            <Link href="/challenges" type="supporting" color="secondary">
              Challenges
            </Link>
            <Link href="/leaderboard" type="supporting" color="secondary">
              Leaderboard
            </Link>
            <Link href="/#how-it-works" type="supporting" color="secondary">
              How it works
            </Link>
            {isAuthenticated ? (
              <Link href="/profile" type="supporting" color="secondary">
                Profile
              </Link>
            ) : (
              <Button
                label="Sign in"
                variant="ghost"
                size="sm"
                clickAction={() => login()}
              />
            )}
          </HStack>
        </HStack>
        <Divider />
        <Text type="supporting" color="secondary">
          Built for developers and companies who value verified work.
        </Text>
      </VStack>
    </Section>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { isAuthenticated, roles, login, logout } = useAuth();

  return (
    <>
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
                <TopNavItem
                  label="Challenges"
                  href="/challenges"
                  isSelected={pathname.startsWith("/challenges")}
                />
                <TopNavItem
                  label="Leaderboard"
                  href="/leaderboard"
                  isSelected={pathname === "/leaderboard"}
                />
              </>
            }
            endContent={
              <HStack gap={2} vAlign="center">
                <ThemeModeControl />
                {isAuthenticated ? (
                  <>
                    <Button
                      label="Open workspace"
                      variant="primary"
                      size="sm"
                      href={workspaceHome(roles)}
                    />
                    <Button
                      label="Sign out"
                      variant="ghost"
                      size="sm"
                      clickAction={() => logout()}
                    />
                  </>
                ) : (
                  <Button
                    label="Sign in"
                    variant="primary"
                    size="sm"
                    clickAction={() => login()}
                  />
                )}
              </HStack>
            }
          />
        }
      >
        {children}
      </AppShell>
      <PublicFooter />
    </>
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
              <TopNavItem
                label="Challenges"
                href="/challenges"
                isSelected={pathname.startsWith("/challenges")}
              />
              <TopNavItem
                label="Leaderboard"
                href="/leaderboard"
                isSelected={pathname === "/leaderboard"}
              />
            </>
          }
          endContent={
            <HStack gap={2} vAlign="center">
              <ThemeModeControl />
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
          header={<SideNavHeading icon={<Avatar src="/arene-logo.svg" alt="Arène" name="Arène" size={28} shape="rounded" />} heading="Arène" headingHref={workspaceHome(roles)} />}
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
