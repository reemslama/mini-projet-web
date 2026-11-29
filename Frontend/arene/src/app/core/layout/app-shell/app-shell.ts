import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleUserRound,
  lucideClipboardCheck,
  lucideClipboardList,
  lucideFileText,
  lucideGavel,
  lucideLayoutDashboard,
  lucideLogOut,
  lucideMedal,
  lucideMenu,
  lucidePanelLeft,
  lucideSearch,
  lucideSquarePen,
  lucideTarget,
  lucideTrophy,
  lucideUsers,
} from '@ng-icons/lucide';

import { AuthService } from '@/core/auth';
import type { AppRole } from '@/core/models/arena.models';
import { ZardAvatarComponent } from '@/shared/components/avatar';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardDropdownImports } from '@/shared/components/dropdown/dropdown.imports';
import { ZardSeparatorComponent } from '@/shared/components/separator';
import { ZardSheetImports } from '@/shared/components/sheet/sheet.imports';

import { ThemeToggleComponent } from '../theme-toggle/theme-toggle';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  roles: AppRole[];
}

const ADMIN_NAV: readonly NavItem[] = [
  { label: 'Overview', path: '/admin', icon: 'lucideLayoutDashboard', roles: ['ADMIN'] },
  { label: 'Users', path: '/admin', icon: 'lucideUsers', roles: ['ADMIN'] },
  { label: 'Disputes', path: '/admin', icon: 'lucideGavel', roles: ['ADMIN'] },
];

const COMPANY_NAV: readonly NavItem[] = [
  { label: 'Dashboard', path: '/company', icon: 'lucideLayoutDashboard', roles: ['COMPANY'] },
  { label: 'My Challenges', path: '/company', icon: 'lucideTarget', roles: ['COMPANY'] },
  { label: 'Create Challenge', path: '/company/challenges/new', icon: 'lucideSquarePen', roles: ['COMPANY'] },
  { label: 'Leaderboards', path: '/leaderboard', icon: 'lucideTrophy', roles: ['COMPANY'] },
  { label: 'Profile', path: '/profile', icon: 'lucideCircleUserRound', roles: ['COMPANY'] },
];

const DEVELOPER_NAV: readonly NavItem[] = [
  { label: 'Dashboard', path: '/dev', icon: 'lucideLayoutDashboard', roles: ['DEVELOPER'] },
  { label: 'Browse Challenges', path: '/challenges', icon: 'lucideSearch', roles: ['DEVELOPER'] },
  { label: 'My Registrations', path: '/dev/registrations', icon: 'lucideClipboardList', roles: ['DEVELOPER'] },
  { label: 'My Teams', path: '/dev/teams', icon: 'lucideUsers', roles: ['DEVELOPER'] },
  { label: 'My Submissions', path: '/dev', icon: 'lucideFileText', roles: ['DEVELOPER'] },
  { label: 'Reputation', path: '/profile', icon: 'lucideMedal', roles: ['DEVELOPER'] },
  { label: 'Leaderboards', path: '/leaderboard', icon: 'lucideTrophy', roles: ['DEVELOPER'] },
  { label: 'Profile', path: '/profile', icon: 'lucideCircleUserRound', roles: ['DEVELOPER'] },
];

const EXPERT_NAV: readonly NavItem[] = [
  { label: 'Dashboard', path: '/expert', icon: 'lucideLayoutDashboard', roles: ['EXPERT'] },
  { label: 'Evaluations', path: '/expert', icon: 'lucideClipboardCheck', roles: ['EXPERT'] },
  { label: 'Leaderboards', path: '/expert/leaderboard', icon: 'lucideTrophy', roles: ['EXPERT'] },
  { label: 'Profile', path: '/profile', icon: 'lucideCircleUserRound', roles: ['EXPERT'] },
];

const ALL_NAV: readonly NavItem[] = [...ADMIN_NAV, ...COMPANY_NAV, ...DEVELOPER_NAV, ...EXPERT_NAV];

@Component({
  selector: 'app-shell',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    NgIcon,
    ZardAvatarComponent,
    ZardButtonComponent,
    ...ZardDropdownImports,
    ZardSeparatorComponent,
    ...ZardSheetImports,
    ThemeToggleComponent,
  ],
  viewProviders: [
    provideIcons({
      lucideCircleUserRound,
      lucideClipboardCheck,
      lucideClipboardList,
      lucideFileText,
      lucideGavel,
      lucideLayoutDashboard,
      lucideLogOut,
      lucideMedal,
      lucideMenu,
      lucidePanelLeft,
      lucideSearch,
      lucideSquarePen,
      lucideTarget,
      lucideTrophy,
      lucideUsers,
    }),
  ],
  templateUrl: './app-shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly collapsed = signal(false);
  protected readonly menuOpen = signal(false);

  protected readonly items = computed(() =>
    ALL_NAV.filter(item => this.auth.hasRole('ADMIN') || item.roles.some(role => this.auth.hasRole(role))),
  );

  protected readonly displayName = computed(() => this.auth.user()?.displayName || 'Account');

  protected readonly initials = computed(() => {
    const parts = (this.auth.user()?.displayName ?? '').split(/\s+/).filter(Boolean);
    return parts
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join('');
  });

  protected logout(): void {
    void this.auth.logout();
  }
}
