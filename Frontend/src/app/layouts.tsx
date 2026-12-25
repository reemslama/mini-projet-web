import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Stack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { useAuth } from "../core/auth/auth";
import type { AppRole } from "../core/models/arena.models";

type NavItem = { label: string; to: string };

const publicItems: NavItem[] = [
  { label: "Home", to: "/" },
  { label: "Challenges", to: "/challenges" },
  { label: "Leaderboard", to: "/leaderboard" },
];

function roleItems(roles: AppRole[]): NavItem[] {
  const items: NavItem[] = [];
  if (roles.includes("DEVELOPER")) {
    items.push(
      { label: "Dev dashboard", to: "/dev" },
      { label: "Registrations", to: "/dev/registrations" },
      { label: "Teams", to: "/dev/teams" },
      { label: "New submission", to: "/dev/submissions/new" },
    );
  }
  if (roles.includes("COMPANY")) {
    items.push(
      { label: "Company dashboard", to: "/company" },
      { label: "New challenge", to: "/company/challenges/new" },
      { label: "Monitoring", to: "/company/monitoring" },
    );
  }
  if (roles.includes("EXPERT")) {
    items.push(
      { label: "Review queue", to: "/expert" },
      { label: "Expert leaderboard", to: "/expert/leaderboard" },
    );
  }
  if (roles.includes("ADMIN")) {
    items.push({ label: "Admin", to: "/admin" });
  }
  return items;
}

function NavButtons({ items }: { items: NavItem[] }) {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <Stack gap={1} align="center" wrap="wrap">
      {items.map((item) => {
        const active = item.to === "/" ? location.pathname === "/" : location.pathname === item.to;
        return (
          <Button
            key={item.to}
            label={item.label}
            variant={active ? "primary" : "ghost"}
            size="sm"
            onClick={() => navigate(item.to)}
          />
        );
      })}
    </Stack>
  );
}

function Brand() {
  const navigate = useNavigate();
  return (
    <Stack gap={1} align="center">
      <Button label="Arène" variant="ghost" size="md" onClick={() => navigate("/")} />
      <Badge label="beta" variant="neutral" />
    </Stack>
  );
}

export function PublicShell() {
  const { isAuthenticated, user, login, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <Stack minHeight="100vh" gap={0}>
      <Stack padding={4} paddingInline={6} gap={4} align="center" justify="between" wrap="wrap">
        <Stack gap={4} align="center" wrap="wrap">
          <Brand />
          <NavButtons items={publicItems} />
        </Stack>
        <Stack gap={2} align="center" wrap="wrap">
          {isAuthenticated ? (
            <>
              <Button label="My space" variant="secondary" size="sm" onClick={() => navigate("/dev")} />
              <Button label={user?.name ?? "Profile"} variant="ghost" size="sm" onClick={() => navigate("/profile")} />
              <Button label="Log out" variant="ghost" size="sm" onClick={() => void logout()} />
            </>
          ) : (
            <Button label="Sign in" variant="primary" size="sm" onClick={() => void login(window.location.href)} />
          )}
        </Stack>
      </Stack>
      <Divider />
      <Stack padding={6} gap={6} maxWidth={1200} width="100%" align="stretch">
        <Outlet />
      </Stack>
    </Stack>
  );
}

export function AppShell() {
  const { user, roles, logout, login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const items = roleItems(roles);
  return (
    <Stack minHeight="100vh" gap={0}>
      <Stack padding={4} paddingInline={6} gap={4} align="center" justify="between" wrap="wrap">
        <Stack gap={4} align="center" wrap="wrap">
          <Brand />
          <NavButtons items={[...publicItems, ...items]} />
        </Stack>
        <Stack gap={2} align="center" wrap="wrap">
          {user ? <Text type="supporting" color="secondary">{user.name}</Text> : null}
          <Button label="Profile" variant="ghost" size="sm" onClick={() => navigate("/profile")} />
          {isAuthenticated ? (
            <Button label="Log out" variant="ghost" size="sm" onClick={() => void logout()} />
          ) : (
            <Button label="Sign in" variant="primary" size="sm" onClick={() => void login(window.location.href)} />
          )}
        </Stack>
      </Stack>
      <Divider />
      <Grid columns={{ minWidth: 240, max: 2 }} gap={0} minHeight="calc(100vh - 73px)">
        <Stack padding={4} gap={2}>
          <Text type="label" color="secondary">Workspace</Text>
          <NavButtons items={items} />
          <Divider />
          <Button label="Profile" variant="ghost" size="sm" onClick={() => navigate("/profile")} />
          <Button label="Reputation" variant="ghost" size="sm" onClick={() => navigate(user ? `/reputation/${user.id}` : "/leaderboard")} />
        </Stack>
        <Stack padding={6} gap={6}>
          <Outlet />
        </Stack>
      </Grid>
    </Stack>
  );
}
