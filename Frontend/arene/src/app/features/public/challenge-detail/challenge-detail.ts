import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { findChallenge, type FixtureChallenge } from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiDialogComponent,
  UiMetricComponent,
  UiMetricRailComponent,
  UiNoticeComponent,
  UiProgressComponent,
  UiTabsComponent,
  type UiTab,
} from '@/shared/ui/kit';

type PrizeItem = FixtureChallenge['prizes'][number];

const TAB_IDS = ['overview', 'requirements', 'criteria', 'prizes', 'submissions'] as const;

@Component({
  selector: 'app-challenge-detail',
  standalone: true,
  imports: [
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiDialogComponent,
    UiMetricComponent,
    UiMetricRailComponent,
    UiNoticeComponent,
    UiProgressComponent,
    UiTabsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-10">
      <nav aria-label="Breadcrumb" class="text-xs text-muted-foreground">
        <a routerLink="/challenges" class="hover:text-primary">Challenges</a>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{{ challenge().title }}</span>
      </nav>

      <header class="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <h1 class="text-3xl font-semibold tracking-tight text-foreground">
            {{ challenge().title }}
          </h1>
          <p class="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <ui-badge [tone]="challenge().statusTone">{{ challenge().status }}</ui-badge>
            <span>{{ closesText() }}</span>
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          @if (registered()) {
            <button uiButton variant="secondary" type="button" disabled>Registered</button>
          } @else {
            <button uiButton variant="primary" type="button" (click)="registerOpen.set(true)">
              Register
            </button>
          }
        </div>
      </header>

      @if (registered()) {
        <div class="mt-4">
          <ui-notice tone="success">You are registered for this challenge.</ui-notice>
        </div>
      }

      <div class="mt-8">
        <ui-tabs
          [tabs]="tabs"
          [active]="activeTab()"
          (activeChange)="onTabChange($event)"
          ariaLabel="Challenge sections"
        />
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section
          class="min-w-0"
          role="tabpanel"
          [id]="activeTab()"
          [attr.aria-labelledby]="'tab-' + activeTab()"
        >
          @switch (activeTab()) {
            @case ('overview') {
              <ui-card>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="text-base font-semibold text-foreground">Overview</h2>
                  <span class="text-xs text-muted-foreground">Posted {{ challenge().posted }}</span>
                </div>
                <p class="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {{ challenge().description }}
                </p>
              </ui-card>
            }
            @case ('requirements') {
              <ui-card>
                <h2 class="text-base font-semibold text-foreground">Requirements</h2>
                <ul class="mt-3 divide-y divide-border-subtle">
                  @for (requirement of challenge().requirements; track requirement.title) {
                    <li class="py-3 first:pt-0 last:pb-0">
                      <p class="text-sm font-medium text-foreground">{{ requirement.title }}</p>
                      <p class="mt-0.5 text-sm text-muted-foreground">{{ requirement.detail }}</p>
                    </li>
                  }
                </ul>
              </ui-card>
            }
            @case ('criteria') {
              <ui-card>
                <h2 class="text-base font-semibold text-foreground">Acceptance criteria</h2>
                <ul class="mt-3 flex flex-col gap-4">
                  @for (criterion of challenge().criteria; track criterion.title) {
                    <li>
                      <p class="text-sm font-medium text-foreground">{{ criterion.title }}</p>
                      <code
                        class="arena-mono mt-2 block overflow-x-auto rounded-lg border border-border bg-soft px-3 py-2 text-xs text-primary-pressed"
                      >
                        {{ criterion.command }}
                      </code>
                    </li>
                  }
                </ul>
              </ui-card>
            }
            @case ('prizes') {
              <ui-card>
                <h2 class="text-base font-semibold text-foreground">Prizes</h2>
                <ul class="mt-3 divide-y divide-border-subtle">
                  @for (prize of prizes(); track prize.rank) {
                    <li class="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <span class="flex items-center gap-3">
                        <span
                          class="flex size-7 items-center justify-center rounded-full bg-soft font-mono text-xs font-bold text-primary-pressed"
                        >
                          {{ prize.rank }}
                        </span>
                        <span class="text-sm font-medium text-foreground">{{ prize.label }}</span>
                      </span>
                      <span class="font-mono text-sm font-semibold text-foreground">
                        {{ prize.amount }}
                      </span>
                    </li>
                  }
                </ul>
              </ui-card>
            }
            @case ('submissions') {
              <ui-card>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="text-base font-semibold text-foreground">Submissions</h2>
                  <span class="text-xs text-muted-foreground">
                    {{ challenge().teams }} registered teams
                  </span>
                </div>
                <div class="mt-4">
                  <ui-metric-rail>
                    <ui-metric [value]="challenge().submissions" label="Submissions" tone="primary" />
                    <ui-metric [value]="challenge().teams" label="Registered teams" />
                    <ui-metric [value]="challenge().status" label="Status" />
                    <ui-metric
                      [value]="challenge().daysLeft > 0 ? challenge().daysLeft : 'Today'"
                      label="Days left"
                      tone="amber"
                    />
                  </ui-metric-rail>
                </div>
                <p class="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {{ challenge().deadlineNote }}
                </p>
              </ui-card>
            }
          }
        </section>

        <aside class="flex h-fit flex-col gap-4" aria-label="Challenge summary">
          <ui-card>
            <h2 class="text-sm font-semibold text-foreground">Prize podium</h2>
            <ol class="mt-4 grid grid-cols-3 items-end gap-2">
              @for (prize of podium(); track prize.rank) {
                <li
                  class="flex flex-col items-center rounded-lg border px-2 py-3 text-center"
                  [class.border-primary]="prize.rank === 1"
                  [class.bg-soft]="prize.rank === 1"
                  [class.border-border]="prize.rank !== 1"
                  [class.bg-surface-dim]="prize.rank !== 1"
                >
                  <span
                    class="flex size-6 items-center justify-center rounded-full font-mono text-xs font-bold"
                    [class.bg-primary]="prize.rank === 1"
                    [class.text-primary-foreground]="prize.rank === 1"
                    [class.bg-card]="prize.rank !== 1"
                    [class.text-muted-foreground]="prize.rank !== 1"
                  >
                    {{ prize.rank }}
                  </span>
                  <span
                    class="mt-2 font-mono text-sm font-bold"
                    [class.text-primary-pressed]="prize.rank === 1"
                    [class.text-foreground]="prize.rank !== 1"
                    [class.text-base]="prize.rank === 1"
                  >
                    {{ prize.amount }}
                  </span>
                  <span class="mt-0.5 text-xs text-muted-foreground">{{ prize.label }}</span>
                </li>
              }
            </ol>
          </ui-card>

          <ui-card>
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-semibold text-foreground">Deadline</h2>
              <ui-badge tone="amber">{{ deadlineBadge() }}</ui-badge>
            </div>
            <p class="mt-2 text-sm text-muted-foreground">{{ challenge().deadlineNote }}</p>
            <div class="mt-3">
              <ui-progress
                [value]="challenge().progress"
                tone="violet"
                [label]="challenge().title + ' timeline progress'"
              />
            </div>
            <p class="mt-1.5 text-xs text-muted-foreground">
              {{ challenge().progress }}% of the submission window elapsed
            </p>
          </ui-card>

          <ui-notice tone="neutral">
            Registered teams: {{ challenge().teams }} · Submissions: {{ challenge().submissions }} ·
            Status: {{ challenge().status }}
          </ui-notice>
        </aside>
      </div>

      <ui-dialog
        [(open)]="registerOpen"
        title="Register for this challenge?"
        [description]="registerDescription()"
        confirmLabel="Register"
        cancelLabel="Cancel"
        (confirmed)="register()"
      />
    </main>
  `,
})
export class ChallengeDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tabs: readonly UiTab[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'requirements', label: 'Requirements' },
    { id: 'criteria', label: 'Acceptance criteria' },
    { id: 'prizes', label: 'Prizes' },
    { id: 'submissions', label: 'Submissions' },
  ];

  readonly challenge = signal<FixtureChallenge>(
    findChallenge(this.route.snapshot.paramMap.get('id')),
  );
  readonly activeTab = signal<string>(this.initialTab());
  readonly registerOpen = signal(false);
  readonly registered = signal(false);

  protected readonly closesText = computed(() => {
    const days = this.challenge().daysLeft;
    if (days <= 0) {
      return 'Closes today';
    }
    return days === 1 ? 'Closes in 1 day' : `Closes in ${days} days`;
  });

  protected readonly deadlineBadge = computed(() => {
    const days = this.challenge().daysLeft;
    return days <= 0 ? 'Today' : `${days} days`;
  });

  protected readonly registerDescription = computed(
    () =>
      `Register to compete in ${this.challenge().title}. You will be able to submit a repository before submissions close on ${this.challenge().closes}.`,
  );

  protected readonly prizes = computed<readonly PrizeItem[]>(() =>
    [...this.challenge().prizes].sort((left, right) => left.rank - right.rank),
  );

  protected readonly podium = computed<readonly PrizeItem[]>(() => {
    const sorted = this.prizes();
    const first = sorted.find((prize) => prize.rank === 1);
    const second = sorted.find((prize) => prize.rank === 2);
    const third = sorted.find((prize) => prize.rank === 3);
    return [second, first, third].filter((prize): prize is PrizeItem => prize !== undefined);
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.challenge.set(findChallenge(params.get('id')));
      this.registered.set(false);
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const tab = params.get('tab');
      if (isTabId(tab) && tab !== this.activeTab()) {
        this.activeTab.set(tab);
      }
    });
  }

  protected onTabChange(tab: string): void {
    if (!isTabId(tab)) {
      return;
    }
    this.activeTab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected register(): void {
    this.registered.set(true);
  }

  private initialTab(): string {
    const tab = this.route.snapshot.queryParamMap.get('tab');
    return isTabId(tab) ? tab : 'overview';
  }
}

function isTabId(value: string | null): value is (typeof TAB_IDS)[number] {
  return value !== null && (TAB_IDS as readonly string[]).includes(value);
}
