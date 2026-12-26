/**
 * Application shells for the Arène design system.
 *
 *  - MarketingLayout: the public landing page (hero, sections, footer).
 *  - AppLayout: the shared shell used by every other screen — a fixed left
 *    rail grouped by space, and a top bar carrying the breadcrumb, search and
 *    the single primary action of the screen (design: "Coque commune").
 */

import { useEffect, useState, type ReactNode } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightStartOnRectangleIcon,
  ChartBarIcon,
  ClipboardDocumentIcon,
  CodeBracketIcon,
  GlobeAltIcon,
  HomeIcon,
  PlusIcon,
  ShieldCheckIcon,
  StarIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../core/auth/auth";
import type { AppRole } from "../core/models/arena.models";
import { Button } from "./ui";

/** First screen the user is allowed to reach, given their roles. */
export function workspaceHome(roles: AppRole[]): string {
  if (roles.includes("ADMIN")) return "/admin";
  if (roles.includes("COMPANY")) return "/company";
  if (roles.includes("EXPERT")) return "/expert";
  if (roles.includes("DEVELOPER")) return "/dev";
  return "/profile";
}

const ICONS: Record<string, typeof HomeIcon> = {
  home: HomeIcon,
  clipboard: ClipboardDocumentIcon,
  users: UsersIcon,
  code: CodeBracketIcon,
  plus: PlusIcon,
  chart: ChartBarIcon,
  trophy: TrophyIcon,
  shield: ShieldCheckIcon,
  user: UserIcon,
  star: StarIcon,
  globe: GlobeAltIcon,
};

export type NavEntry = { label: string; href: string; icon: string };

const PUBLIC_ITEMS: NavEntry[] = [
  { label: "Marketplace", href: "/challenges", icon: "globe" },
  { label: "Classement", href: "/leaderboard", icon: "trophy" },
];

const DEVELOPER_ITEMS: NavEntry[] = [
  { label: "Tableau de bord", href: "/dev", icon: "home" },
  { label: "Inscriptions", href: "/dev/registrations", icon: "clipboard" },
  { label: "Équipe", href: "/dev/teams", icon: "users" },
  { label: "Soumettre un dépôt", href: "/dev/submissions/new", icon: "code" },
];

const COMPANY_ITEMS: NavEntry[] = [
  { label: "Vue d'ensemble", href: "/company", icon: "home" },
  { label: "Créer un défi", href: "/company/challenges/new", icon: "plus" },
  { label: "Monitoring", href: "/company/monitoring", icon: "chart" },
];

const EXPERT_ITEMS: NavEntry[] = [
  { label: "Espace jury", href: "/expert", icon: "clipboard" },
  { label: "Classement et gagnants", href: "/expert/leaderboard", icon: "trophy" },
];

const ADMIN_ITEMS: NavEntry[] = [{ label: "Administration", href: "/admin", icon: "shield" }];

function isActive(pathname: string, href: string): boolean {
  if (href === "/challenges" || href === "/leaderboard") return pathname.startsWith(href);
  if (href === "/dev" || href === "/company" || href === "/expert" || href === "/admin") {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return pathname === href;
}

function NavItem({ entry, current }: { entry: NavEntry; current: boolean }) {
  const Icon = ICONS[entry.icon] ?? HomeIcon;
  return (
    <RouterLink
      to={entry.href}
      className="nav-item"
      aria-current={current ? "page" : undefined}
    >
      <Icon width={18} height={18} aria-hidden="true" />
      <span>{entry.label}</span>
    </RouterLink>
  );
}

function primaryAction(roles: AppRole[]): { label: string; href: string } {
  if (roles.includes("COMPANY")) return { label: "Nouveau défi", href: "/company/challenges/new" };
  if (roles.includes("DEVELOPER")) return { label: "Soumettre un dépôt", href: "/dev/submissions/new" };
  if (roles.includes("EXPERT")) return { label: "Espace jury", href: "/expert" };
  if (roles.includes("ADMIN")) return { label: "Administration", href: "/admin" };
  return { label: "Participer à un défi", href: "/challenges" };
}

function SearchBox() {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");
  return (
    <form
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        navigate(term.trim() ? `/challenges?search=${encodeURIComponent(term.trim())}` : "/challenges");
      }}
    >
      <input
        type="search"
        placeholder="Rechercher un défi…"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        aria-label="Rechercher un défi"
      />
    </form>
  );
}

function RailFooter() {
  const { isAuthenticated, user, roles, logout } = useAuth();
  if (!isAuthenticated || !user) {
    return (
      <div className="aside-foot">
        <Button label="Se connecter" variant="primary" size="sm" to="/login" />
      </div>
    );
  }
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="aside-foot">
      <span className="avatar">{initials}</span>
      <span className="who">
        <b>{user.name}</b>
        <span>{roles[0] ?? "membre"}</span>
      </span>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => void logout()}
        aria-label="Se déconnecter"
        title="Se déconnecter"
      >
        <ArrowRightStartOnRectangleIcon width={16} height={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size - 14} height={size - 14} viewBox="0 0 16 16">
        <path
          d="M2 13 8 2l6 11"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="10" r="1.6" fill="#fff" />
      </svg>
    </span>
  );
}

export function AppLayout({
  children,
  crumb,
  primaryAction: primary,
}: {
  children: ReactNode;
  crumb?: string;
  primaryAction?: { label: string; href: string };
}) {
  const { pathname } = useLocation();
  const { isAuthenticated, roles, ready, user } = useAuth();
  const action = primary ?? primaryAction(roles);

  const groups: { title: string; items: NavEntry[] }[] = [{ title: "Public", items: PUBLIC_ITEMS }];
  if (roles.includes("DEVELOPER")) groups.push({ title: "Développeur", items: DEVELOPER_ITEMS });
  if (roles.includes("COMPANY")) groups.push({ title: "Entreprise", items: COMPANY_ITEMS });
  if (roles.includes("EXPERT")) groups.push({ title: "Jury", items: EXPERT_ITEMS });
  if (roles.includes("ADMIN")) groups.push({ title: "Administration", items: ADMIN_ITEMS });
  if (isAuthenticated) {
    groups.push({
      title: "Compte",
      items: [
        { label: "Profil", href: "/profile", icon: "user" },
        ...(user?.backendUserId
          ? [{ label: "Réputation", href: `/reputation/${user.backendUserId}`, icon: "star" }]
          : []),
      ],
    });
  }

  return (
    <div className="app">
      <aside>
        <RouterLink to="/" className="brand">
          <BrandMark />
          <span>Arène</span>
        </RouterLink>
        {groups.map((group) => (
          <div key={group.title} className="stack gap-1">
            <div className="nav-label">{group.title}</div>
            {group.items.map((entry) => (
              <NavItem key={entry.href} entry={entry} current={isActive(pathname, entry.href)} />
            ))}
          </div>
        ))}
        <RailFooter />
      </aside>

      <div className="main">
        <div className="topbar">
          <span className="crumb">{crumb ?? breadcrumb(pathname)}</span>
          <SearchBox />
          {ready ? (
            <Button label={action.label} variant="primary" size="sm" href={action.href} />
          ) : null}
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}

function breadcrumb(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "Arène";
  return ["Arène", ...segments.map((s) => decodeURIComponent(s))].join(" · ");
}

/* ------------------------------------------------------------ marketing */

export function MarketingLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated, roles } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="marketing">
      <header className={`nav ${scrolled ? "scrolled" : ""}`}>
        <div className="wrap nav-inner">
          <RouterLink to="/" className="logo">
            <span className="logo-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16">
                <path
                  d="M2 13 8 2l6 11"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <circle cx="8" cy="10" r="1.6" fill="#fff" />
              </svg>
            </span>
            Arène
          </RouterLink>

          <nav className="nav-links" aria-label="Navigation principale">
            <a className="link" href="#how-it-works">
              Comment ça marche
            </a>
            <a className="link" href="#for-who">
              Pour qui
            </a>
            <a className="link" href="#verification">
              Vérification
            </a>
            <RouterLink className="link" to="/challenges">
              Marketplace
            </RouterLink>
          </nav>

          <div className="row gap-2">
            <Button label="Marketplace" variant="ghost" size="sm" href="/challenges" />
            {isAuthenticated ? (
              <Button label="Ouvrir l'espace" variant="primary" size="sm" href={workspaceHome(roles)} />
            ) : (
              <Button label="Se connecter" variant="primary" size="sm" href="/login" />
            )}
          </div>
        </div>
      </header>

      {children}

      <footer>
        <div className="wrap">
          <div className="foot">
            <span>© {new Date().getFullYear()} Arène. Plateforme de hackathons et de bounties.</span>
            <nav aria-label="Pied de page">
              <RouterLink to="/challenges">Marketplace</RouterLink>
              <RouterLink to="/leaderboard">Classement</RouterLink>
              <a href="#how-it-works">Comment ça marche</a>
              {isAuthenticated ? (
                <RouterLink to="/profile">Profil</RouterLink>
              ) : (
                <RouterLink to="/login">Connexion</RouterLink>
              )}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
