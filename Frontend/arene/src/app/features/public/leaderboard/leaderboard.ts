import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardNativeSelectDirective } from '@/shared/components/native-select';
import { ZardSkeletonComponent } from '@/shared/components/skeleton';
import { ZardTableImports } from '@/shared/components/table/table.imports';
import { EmptyStateComponent, ErrorStateComponent, PageHeaderComponent } from '@/shared/ui';

import { ReputationApi, type RankingEntry } from '@/api-clients/ms6-reputation';
import type { ApiError, ViewState } from '@/core/models/arena.models';

function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as Partial<ApiError>;
    return {
      status: typeof candidate.status === 'number' ? candidate.status : 0,
      message:
        typeof candidate.message === 'string' && candidate.message.length > 0
          ? candidate.message
          : 'The rankings could not be loaded.',
      ...(typeof candidate.timestamp === 'string' ? { timestamp: candidate.timestamp } : {}),
      ...(typeof candidate.error === 'string' ? { error: candidate.error } : {}),
      ...(typeof candidate.path === 'string' ? { path: candidate.path } : {}),
    };
  }
  return { status: 0, message: 'The rankings could not be loaded.' };
}

@Component({
  selector: 'app-public-leaderboard',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ZardButtonComponent,
    ZardInputComponent,
    ZardNativeSelectDirective,
    ZardSkeletonComponent,
    ZardTableImports,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-10">
      <app-page-header
        title="Leaderboard"
        description="Global rankings from the reputation service. Filter by one skill."
      />

      <form
        class="arena-card mt-8 flex flex-col gap-4 p-4 sm:flex-row sm:items-end"
        [formGroup]="filters"
        (ngSubmit)="applyFilters()"
        aria-label="Ranking filters"
      >
        <div class="flex flex-1 flex-col gap-1.5">
          <label for="ranking-skill" class="text-xs font-medium text-foreground">Skill</label>
          <input
            id="ranking-skill"
            z-input
            type="text"
            formControlName="skill"
            autocomplete="off"
            placeholder="Single skill"
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="ranking-size" class="text-xs font-medium text-foreground">Page size</label>
          <select id="ranking-size" z-native-select formControlName="size">
            <option [ngValue]="10">10</option>
            <option [ngValue]="20">20</option>
            <option [ngValue]="50">50</option>
          </select>
        </div>
        <div class="flex gap-2">
          <button z-button type="submit">Apply</button>
          <button z-button zType="outline" type="button" (click)="resetFilters()">Reset</button>
        </div>
      </form>

      @switch (state()) {
        @case ('loading') {
          <div class="arena-card mt-8 p-4" aria-busy="true" aria-label="Loading rankings">
            @for (placeholder of skeletonRows; track $index) {
              <div class="flex gap-8 border-b border-border py-3 last:border-0">
                <z-skeleton class="h-4 w-10" />
                <z-skeleton class="h-4 w-48" />
                <z-skeleton class="h-4 w-20" />
              </div>
            }
          </div>
        }
        @case ('error') {
          <div class="mt-8">
            <app-error-state
              [error]="error()"
              title="Rankings could not be loaded"
              (retry)="retry()"
            />
          </div>
        }
        @case ('empty') {
          <div class="mt-8">
            <app-empty-state
              title="No rankings yet"
              message="No ranking entries were returned for this filter."
              actionLabel="Clear filter"
              (action)="resetFilters()"
            />
          </div>
        }
        @case ('success') {
          <section class="arena-card mt-8 overflow-x-auto" aria-labelledby="ranking-heading">
            <h2 id="ranking-heading" class="sr-only">Global rankings</h2>
            <table z-table class="min-w-[520px]">
              <caption class="sr-only">
                Rankings returned by the reputation API, ordered as provided by the API.
              </caption>
              <thead z-table-header>
                <tr z-table-row>
                  <th z-table-head scope="col">Rank</th>
                  <th z-table-head scope="col">Display name</th>
                  <th z-table-head scope="col" class="text-right">Score</th>
                </tr>
              </thead>
              <tbody z-table-body>
                @for (entry of entries(); track entry.developerId ?? $index) {
                  <tr z-table-row>
                    <td z-table-cell class="arena-mono">{{ entry.rank ?? '' }}</td>
                    <td z-table-cell>{{ entry.displayName ?? 'Name unavailable' }}</td>
                    <td z-table-cell class="arena-mono text-right">
                      {{ entry.score ?? 'n/a' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </section>

          <nav
            class="mt-6 flex flex-wrap items-center justify-between gap-3"
            aria-label="Ranking pagination"
          >
            <button
              z-button
              zType="outline"
              type="button"
              [zDisabled]="page() === 0"
              (click)="goToPage(page() - 1)"
            >
              Previous
            </button>
            <p class="text-sm text-muted-foreground" aria-live="polite">
              Page {{ page() + 1 }} · {{ entries().length }} rows returned
            </p>
            <button
              z-button
              zType="outline"
              type="button"
              [zDisabled]="!hasMore()"
              (click)="goToPage(page() + 1)"
            >
              Next
            </button>
          </nav>
        }
      }
    </main>
  `,
})
export class PublicLeaderboardComponent {
  private readonly api = inject(ReputationApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly filters = this.formBuilder.group({
    skill: [''],
    size: [20],
  });

  protected readonly skeletonRows = [0, 1, 2, 3, 4];

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly entries = signal<readonly RankingEntry[]>([]);
  readonly page = signal(0);

  private requestId = 0;

  constructor() {
    this.load();
  }

  protected readonly hasMore = () => this.entries().length === this.filters.getRawValue().size;

  protected applyFilters(): void {
    this.page.set(0);
    this.load();
  }

  protected resetFilters(): void {
    this.filters.patchValue({ skill: '', size: 20 });
    this.page.set(0);
    this.load();
  }

  protected goToPage(page: number): void {
    if (page < 0) {
      return;
    }
    this.page.set(page);
    this.load();
  }

  protected retry(): void {
    this.load();
  }

  private load(): void {
    const raw = this.filters.getRawValue();
    const skill = raw.skill.trim();
    const size = raw.size > 0 ? raw.size : 20;

    this.requestId += 1;
    const request = this.requestId;
    this.state.set('loading');
    this.error.set(null);
    this.entries.set([]);

    this.api
      .rankings({ ...(skill ? { skill } : {}), page: this.page(), size })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (entries) => {
          if (request !== this.requestId) {
            return;
          }
          this.entries.set(entries);
          this.state.set(entries.length === 0 ? 'empty' : 'success');
        },
        error: (error: unknown) => {
          if (request !== this.requestId) {
            return;
          }
          this.error.set(toApiError(error));
          this.state.set('error');
        },
      });
  }
}
