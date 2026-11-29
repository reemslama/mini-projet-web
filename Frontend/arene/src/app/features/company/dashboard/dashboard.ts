import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { firstValueFrom } from 'rxjs';

import { ChallengesApi, type Challenge } from '@/api-clients/ms1-challenges';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardButtonComponent } from '@/shared/components/button';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge';

function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null && 'status' in error && 'message' in error) {
    const candidate = error as Partial<ApiError>;
    if (typeof candidate.status === 'number' && typeof candidate.message === 'string') {
      return { status: candidate.status, message: candidate.message };
    }
  }

  return {
    status: 0,
    message: error instanceof Error ? error.message : 'The challenge list could not be loaded.',
  };
}

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    ZardButtonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Company dashboard"
      description="Create drafts, publish challenges and follow submissions."
    >
      <a actions z-button [routerLink]="['/company/challenges/new']">New challenge</a>
    </app-page-header>

    <div
      role="note"
      class="arena-surface mb-5 border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-muted-foreground"
    >
      <p class="font-medium text-foreground">Contract gap: no company profile lookup</p>
      @if (enterpriseId()) {
        <p class="mt-1">
          Filtering by <span class="arena-mono">{{ enterpriseId() }}</span> happens in the browser
          only. The list endpoint has no enterpriseId filter, so this view is not server scoped.
        </p>
      } @else {
        <p class="mt-1">
          No enterpriseId was supplied in the URL. The contract has no company profile endpoint, so
          the unfiltered challenge catalogue is shown. Add ?enterpriseId=your-company-uuid to filter
          this view in the browser.
        </p>
      }
    </div>

    @switch (state()) {
      @case ('loading') {
        <div
          role="status"
          class="arena-surface border px-4 py-8 text-center text-sm text-muted-foreground"
        >
          Loading challenges...
        </div>
      }
      @case ('error') {
        <app-error-state [error]="error()" (retry)="load()" />
      }
      @case ('empty') {
        <app-empty-state
          title="No challenges to show"
          message="Create a first draft or change the enterpriseId query parameter."
          actionLabel="Create a challenge"
          (action)="create()"
        />
      }
      @case ('success') {
        <ul class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          @for (challenge of visibleChallenges(); track challenge.id ?? $index) {
            <li class="arena-surface flex h-full flex-col gap-4 border p-4">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <h2 class="font-heading truncate text-base font-semibold">
                    {{ challenge.title }}
                  </h2>
                  <p class="arena-mono mt-1 truncate text-xs text-muted-foreground">
                    {{ challenge.enterpriseId }}
                  </p>
                </div>
                <app-status-badge kind="challenge" [value]="challenge.status ?? 'DRAFT'" />
              </div>

              <p class="line-clamp-3 text-sm text-muted-foreground">{{ challenge.description }}</p>

              @let tags = challenge.tags ?? [];
              @if (tags.length) {
                <ul class="flex flex-wrap gap-1.5" aria-label="Challenge tags">
                  @for (tag of tags; track tag) {
                    <li class="arena-surface border px-2 py-0.5 text-xs text-muted-foreground">
                      {{ tag }}
                    </li>
                  }
                </ul>
              }

              <div class="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-3">
                @if (challenge.status === 'DRAFT') {
                  <a
                    z-button
                    zType="outline"
                    zSize="sm"
                    [routerLink]="['/company/challenges', challenge.id, 'edit']"
                  >
                    Edit
                  </a>
                }
                <a
                  z-button
                  zType="ghost"
                  zSize="sm"
                  [routerLink]="['/company/monitoring']"
                  [queryParams]="{ challengeId: challenge.id }"
                >
                  Monitoring
                </a>
              </div>
            </li>
          }
        </ul>
      }
    }
  `,
})
export class CompanyDashboardComponent {
  private readonly api = inject(ChallengesApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly challenges = signal<Challenge[]>([]);
  readonly enterpriseId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('enterpriseId'),
  );

  readonly visibleChallenges = computed(() => {
    const enterpriseId = this.enterpriseId();
    const challenges = this.challenges();
    return enterpriseId
      ? challenges.filter((challenge) => challenge.enterpriseId === enterpriseId)
      : challenges;
  });

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);

    try {
      const page = await firstValueFrom(this.api.list());
      this.challenges.set(page.content);
      this.state.set(this.visibleChallenges().length ? 'success' : 'empty');
    } catch (unknownError) {
      this.error.set(toApiError(unknownError));
      this.challenges.set([]);
      this.state.set('error');
    }
  }

  create(): void {
    void this.router.navigate(['/company/challenges/new']);
  }
}
