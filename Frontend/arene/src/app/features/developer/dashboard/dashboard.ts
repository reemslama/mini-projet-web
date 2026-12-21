import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '@/core/auth';
import {
  DEV_ACTIVE_CHALLENGES,
  DEV_ATTENTION,
  RECENT_SUBMISSIONS,
} from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiMetricComponent,
  UiMetricRailComponent,
} from '@/shared/ui/kit';

@Component({
  selector: 'app-developer-dashboard',
  imports: [
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiMetricComponent,
    UiMetricRailComponent,
  ],
  template: `
    <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="min-w-0">
        <p class="text-xs font-medium text-secondary-text">Dashboard</p>
        <h1 class="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Welcome back, {{ displayName() }}
        </h1>
        <p class="mt-1 text-sm text-muted-foreground">Here is what needs your attention.</p>
      </div>
      <a uiButton variant="primary" routerLink="/challenges" class="self-start">Browse challenges</a>
    </header>

    <div class="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
      <ui-card [padded]="false" class="overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
          <h2 class="text-base font-semibold text-foreground">Needs your attention</h2>
          <span class="text-xs text-muted-foreground">{{ attention.length }} items</span>
        </div>
        <ul class="px-5">
          @for (item of attention; track item.title) {
            <li class="border-b border-border-subtle last:border-b-0">
              <a
                [routerLink]="item.route"
                class="group -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-soft"
              >
                <span class="min-w-0 flex-1">
                  <strong class="block text-sm font-semibold text-foreground group-hover:text-primary">
                    {{ item.title }}
                  </strong>
                  <span class="mt-0.5 block text-xs text-muted-foreground">{{ item.detail }}</span>
                </span>
                <ui-badge [tone]="item.tone">{{ item.status }}</ui-badge>
              </a>
            </li>
          }
        </ul>
      </ui-card>

      <section aria-label="Your metrics">
        <ui-metric-rail>
          <ui-metric value="06" label="Registrations" />
          <ui-metric value="03" label="Active submissions" />
          <ui-metric value="78%" label="Pass rate" />
          <ui-metric value="€1.5k" label="Prize earned" />
        </ui-metric-rail>
      </section>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <ui-card [padded]="false" class="overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
          <h2 class="text-base font-semibold text-foreground">Active challenges</h2>
          <span class="text-xs text-muted-foreground">{{ activeChallenges.length }} open</span>
        </div>
        <ul class="px-5">
          @for (challenge of activeChallenges; track challenge.challengeId) {
            <li class="border-b border-border-subtle last:border-b-0">
              <a
                [routerLink]="['/challenges', challenge.challengeId]"
                class="group -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-soft"
              >
                <span class="min-w-0 flex-1">
                  <strong class="block text-sm font-semibold text-foreground group-hover:text-primary">
                    {{ challenge.title }}
                  </strong>
                  <span class="mt-0.5 block text-xs text-muted-foreground">{{ challenge.detail }}</span>
                </span>
                <ui-badge [tone]="challenge.tone">{{ challenge.status }}</ui-badge>
              </a>
            </li>
          }
        </ul>
      </ui-card>

      <ui-card [padded]="false" class="overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
          <h2 class="text-base font-semibold text-foreground">Recent submissions</h2>
          <a
            routerLink="/dev/registrations"
            class="text-xs font-medium text-primary hover:underline"
          >
            View all
          </a>
        </div>
        <ul class="px-5">
          @for (submission of recentSubmissions; track submission.id) {
            <li class="border-b border-border-subtle last:border-b-0">
              <a
                [routerLink]="['/dev/submissions', submission.id]"
                class="group -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-soft"
              >
                <span class="min-w-0 flex-1">
                  <strong class="block text-sm font-semibold text-foreground group-hover:text-primary">
                    {{ submission.repo }} / {{ submission.branch }}
                  </strong>
                  <span class="mt-0.5 block font-mono text-xs text-muted-foreground">
                    {{ submission.sha }}
                  </span>
                </span>
                <span class="flex shrink-0 items-center gap-2.5">
                  <ui-badge [tone]="submission.tone">{{ submission.status }}</ui-badge>
                  <span class="text-xs font-medium text-primary underline-offset-4 group-hover:underline">
                    View
                  </span>
                </span>
              </a>
            </li>
          }
        </ul>
      </ui-card>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeveloperDashboardComponent {
  private readonly auth = inject(AuthService);

  readonly displayName = computed(() => this.auth.user()?.displayName?.trim() || 'Ameen');
  readonly attention = DEV_ATTENTION;
  readonly activeChallenges = DEV_ACTIVE_CHALLENGES;
  readonly recentSubmissions = RECENT_SUBMISSIONS;
}
