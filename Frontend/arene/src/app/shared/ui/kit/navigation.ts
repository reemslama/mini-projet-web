import {
  lucideActivity,
  lucideClipboardCheck,
  lucideClipboardList,
  lucideCircleUserRound,
  lucideCompass,
  lucideFileText,
  lucideGavel,
  lucideLayoutDashboard,
  lucideMedal,
  lucideSquarePen,
  lucideTarget,
  lucideTrophy,
  lucideUsers,
} from '@ng-icons/lucide';

import type { AppRole } from '@/core/models/arena.models';

export type NavGroupLabel = 'Workspace' | 'Account' | 'Admin';

export interface UiNavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
  readonly group: NavGroupLabel;
  readonly exact?: boolean;
  readonly queryParams?: Readonly<Record<string, string>>;
}

const DEVELOPER_NAV: readonly UiNavItem[] = [
  { label: 'Dashboard', path: '/dev', icon: 'lucideLayoutDashboard', group: 'Workspace', exact: true },
  { label: 'Browse challenges', path: '/challenges', icon: 'lucideCompass', group: 'Workspace' },
  { label: 'Registrations', path: '/dev/registrations', icon: 'lucideClipboardList', group: 'Workspace' },
  { label: 'Teams', path: '/dev/teams', icon: 'lucideUsers', group: 'Workspace' },
  { label: 'Submissions', path: '/dev/submissions/new', icon: 'lucideFileText', group: 'Workspace' },
  { label: 'Reputation', path: '/reputation/me', icon: 'lucideMedal', group: 'Account' },
  { label: 'Profile', path: '/profile', icon: 'lucideCircleUserRound', group: 'Account' },
];

const COMPANY_NAV: readonly UiNavItem[] = [
  { label: 'Dashboard', path: '/company', icon: 'lucideLayoutDashboard', group: 'Workspace', exact: true },
  {
    label: 'My challenges',
    path: '/company',
    icon: 'lucideTarget',
    group: 'Workspace',
    queryParams: { view: 'challenges' },
  },
  { label: 'Create challenge', path: '/company/challenges/new', icon: 'lucideSquarePen', group: 'Workspace' },
  { label: 'Monitoring', path: '/company/monitoring', icon: 'lucideActivity', group: 'Workspace' },
];

const EXPERT_NAV: readonly UiNavItem[] = [
  { label: 'Evaluations', path: '/expert', icon: 'lucideClipboardCheck', group: 'Workspace', exact: true },
  { label: 'Leaderboard', path: '/expert/leaderboard', icon: 'lucideTrophy', group: 'Workspace' },
];

const ADMIN_NAV: readonly UiNavItem[] = [
  { label: 'Overview', path: '/admin', icon: 'lucideLayoutDashboard', group: 'Admin', exact: true },
  {
    label: 'Users',
    path: '/admin',
    icon: 'lucideUsers',
    group: 'Admin',
    queryParams: { section: 'users' },
  },
  {
    label: 'Disputes',
    path: '/admin',
    icon: 'lucideGavel',
    group: 'Admin',
    queryParams: { section: 'disputes' },
  },
];

export const NAV_BY_ROLE: Readonly<Record<AppRole, readonly UiNavItem[]>> = {
  DEVELOPER: DEVELOPER_NAV,
  COMPANY: COMPANY_NAV,
  EXPERT: EXPERT_NAV,
  ADMIN: ADMIN_NAV,
};

/** Role-aware sidebar items. Priority: ADMIN, COMPANY, EXPERT, DEVELOPER. */
export function navForRoles(roles: readonly AppRole[]): readonly UiNavItem[] {
  for (const role of ['ADMIN', 'COMPANY', 'EXPERT', 'DEVELOPER'] as const) {
    if (roles.includes(role)) {
      return NAV_BY_ROLE[role];
    }
  }
  return [];
}

export const NAV_ICONS = {
  lucideActivity,
  lucideClipboardCheck,
  lucideClipboardList,
  lucideCircleUserRound,
  lucideCompass,
  lucideFileText,
  lucideGavel,
  lucideLayoutDashboard,
  lucideMedal,
  lucideSquarePen,
  lucideTarget,
  lucideTrophy,
  lucideUsers,
} as const;
