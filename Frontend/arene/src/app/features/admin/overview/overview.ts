import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideClipboardList,
  lucideShieldAlert,
  lucideTrophy,
  lucideUserRound,
} from '@ng-icons/lucide';

import { PageHeaderComponent } from '@/shared/ui/page-header/page-header';

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [RouterLink, NgIcon, PageHeaderComponent],
  providers: [
    provideIcons({
      lucideArrowRight,
      lucideClipboardList,
      lucideShieldAlert,
      lucideTrophy,
      lucideUserRound,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Admin overview"
      description="Navigate the areas backed by the frozen contracts. No administrative data is invented here."
    />

    <nav aria-label="Administration sections" class="grid gap-4 md:grid-cols-3">
      <a
        routerLink="/company"
        class="arena-surface group flex flex-col gap-3 border p-5 transition-colors hover:border-primary/40 focus-visible:border-primary focus-visible:outline-none"
      >
        <ng-icon name="lucideClipboardList" class="size-5 text-primary" />
        <span class="font-heading text-lg font-semibold">Challenges</span>
        <span class="text-sm text-muted-foreground"
          >Open the challenge catalogue and draft editor.</span
        >
        <span class="mt-auto inline-flex items-center gap-1.5 text-sm text-link">
          Open challenges
          <ng-icon name="lucideArrowRight" class="size-4!" />
        </span>
      </a>

      <a
        routerLink="/expert/leaderboard"
        class="arena-surface group flex flex-col gap-3 border p-5 transition-colors hover:border-primary/40 focus-visible:border-primary focus-visible:outline-none"
      >
        <ng-icon name="lucideTrophy" class="size-5 text-primary" />
        <span class="font-heading text-lg font-semibold">Leaderboard</span>
        <span class="text-sm text-muted-foreground"
          >Review rankings returned by the evaluation service.</span
        >
        <span class="mt-auto inline-flex items-center gap-1.5 text-sm text-link">
          Open leaderboard
          <ng-icon name="lucideArrowRight" class="size-4!" />
        </span>
      </a>

      <a
        routerLink="/profile"
        class="arena-surface group flex flex-col gap-3 border p-5 transition-colors hover:border-primary/40 focus-visible:border-primary focus-visible:outline-none"
      >
        <ng-icon name="lucideUserRound" class="size-5 text-primary" />
        <span class="font-heading text-lg font-semibold">Profile</span>
        <span class="text-sm text-muted-foreground">Open the signed in profile and role view.</span>
        <span class="mt-auto inline-flex items-center gap-1.5 text-sm text-link">
          Open profile
          <ng-icon name="lucideArrowRight" class="size-4!" />
        </span>
      </a>
    </nav>

    <section
      aria-labelledby="contract-gap-heading"
      role="note"
      class="arena-surface mt-6 flex flex-col gap-2 border border-warning/30 bg-warning/5 px-5 py-4"
    >
      <h2
        id="contract-gap-heading"
        class="flex items-center gap-2 font-heading text-base font-semibold"
      >
        <ng-icon name="lucideShieldAlert" class="size-4!" />
        Contract gap
      </h2>
      <p>Moderation and dispute endpoints are not defined in the frozen contracts.</p>
      <p class="text-sm text-muted-foreground">
        No moderation queue, dispute list, ban action or appeal action is rendered because none of
        those operations exists in the API contract.
      </p>
    </section>
  `,
})
export class AdminOverviewComponent {}
