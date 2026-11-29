import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, type ParamMap, Router } from '@angular/router';

import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardNativeSelectDirective } from '@/shared/components/native-select';
import { ZardSkeletonComponent } from '@/shared/components/skeleton';
import { ZardSonnerService } from '@/shared/components/sonner';
import {
  ChallengeCardComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  PageHeaderComponent,
} from '@/shared/ui';

import {
  ChallengesApi,
  type Challenge,
  type ChallengeStatus,
  type ChallengeListParams,
} from '@/api-clients/ms1-challenges';
import type { ApiError, ViewState } from '@/core/models/arena.models';

interface StatusOption {
  readonly value: ChallengeStatus | '';
  readonly label: string;
}

interface ListQuery {
  tag: string;
  status: ChallengeStatus | '';
  minPrize: number | null;
  page: number;
  size: number;
}

const STATUSES: readonly ChallengeStatus[] = [
  'DRAFT',
  'PUBLISHED',
  'IN_PROGRESS',
  'JUDGING',
  'CLOSED',
  'CANCELLED',
];

function isChallengeStatus(value: string | null): value is ChallengeStatus {
  return value !== null && STATUSES.includes(value as ChallengeStatus);
}

function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as Partial<ApiError>;
    return {
      status: typeof candidate.status === 'number' ? candidate.status : 0,
      message:
        typeof candidate.message === 'string' && candidate.message.length > 0
          ? candidate.message
          : 'The challenge list could not be loaded.',
      ...(typeof candidate.timestamp === 'string' ? { timestamp: candidate.timestamp } : {}),
      ...(typeof candidate.error === 'string' ? { error: candidate.error } : {}),
      ...(typeof candidate.path === 'string' ? { path: candidate.path } : {}),
    };
  }
  return { status: 0, message: 'The challenge list could not be loaded.' };
}

@Component({
  selector: 'app-challenge-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ZardButtonComponent,
    ZardInputComponent,
    ZardNativeSelectDirective,
    ZardSkeletonComponent,
    ChallengeCardComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-10">
      <app-page-header
        title="Challenges"
        description="Browse challenges filtered by tag, status and minimum prize."
      />

      <form
        class="arena-card mt-8 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3"
        [formGroup]="filters"
        (ngSubmit)="applyFilters()"
        aria-label="Challenge filters"
      >
        <div class="flex flex-col gap-1.5">
          <label for="filter-tag" class="text-xs font-medium text-foreground">Tag</label>
          <input
            id="filter-tag"
            z-input
            type="text"
            formControlName="tag"
            autocomplete="off"
            placeholder="Single tag"
          />
          <p class="text-xs text-muted-foreground">One tag is sent to the challenges API.</p>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="filter-status" class="text-xs font-medium text-foreground">Status</label>
          <select id="filter-status" z-native-select formControlName="status">
            @for (option of statusOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="filter-prize" class="text-xs font-medium text-foreground"
            >Minimum prize</label
          >
          <input
            id="filter-prize"
            z-input
            type="number"
            min="0"
            step="1"
            formControlName="minPrize"
          />
          <p class="text-xs text-muted-foreground">Left empty means no minimum.</p>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="filter-page" class="text-xs font-medium text-foreground">Page</label>
          <input id="filter-page" z-input type="number" min="0" step="1" formControlName="page" />
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="filter-size" class="text-xs font-medium text-foreground">Page size</label>
          <select id="filter-size" z-native-select formControlName="size">
            <option [ngValue]="12">12</option>
            <option [ngValue]="24">24</option>
            <option [ngValue]="48">48</option>
          </select>
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="filter-search" class="text-xs font-medium text-foreground">Text search</label>
          <input
            id="filter-search"
            z-input
            type="search"
            disabled
            title="Text search is not available in the challenges contract yet."
            placeholder="Unavailable"
            aria-describedby="filter-search-note"
          />
          <p id="filter-search-note" class="text-xs text-muted-foreground">
            Text search is not available in the challenges contract yet.
          </p>
        </div>

        <div class="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
          <button z-button type="submit">Apply filters</button>
          <button z-button zType="outline" type="button" (click)="resetFilters()">Reset</button>
        </div>
      </form>

      @switch (state()) {
        @case ('loading') {
          <div
            class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
            aria-label="Loading challenges"
          >
            @for (placeholder of skeletonItems; track $index) {
              <div class="arena-card flex flex-col gap-3 p-5">
                <z-skeleton class="h-5 w-3/4" />
                <z-skeleton class="h-4 w-1/2" />
                <z-skeleton class="h-16 w-full" />
                <z-skeleton class="h-8 w-24" />
              </div>
            }
          </div>
        }
        @case ('error') {
          <div class="mt-8">
            <app-error-state
              [error]="error()"
              title="Challenges could not be loaded"
              (retry)="retry()"
            />
          </div>
        }
        @case ('empty') {
          <div class="mt-8">
            <app-empty-state
              title="No challenges match these filters"
              message="Try another tag, status or minimum prize."
              actionLabel="Reset filters"
              (action)="resetFilters()"
            />
          </div>
        }
        @case ('success') {
          <section class="mt-8" aria-label="Challenge results">
            <p class="mb-4 text-sm text-muted-foreground" aria-live="polite">
              {{ totalElements() }} challenges returned by the API
            </p>
            <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              @for (challenge of challenges(); track challenge.id ?? $index) {
                <app-challenge-card
                  [challenge]="challenge"
                  actionLabel="View details"
                  (action)="openChallenge(challenge)"
                />
              }
            </div>

            <nav
              class="mt-8 flex flex-wrap items-center justify-between gap-3"
              aria-label="Challenge pagination"
            >
              <button
                z-button
                zType="outline"
                type="button"
                [zDisabled]="currentPage() <= 0"
                (click)="goToPage(currentPage() - 1)"
              >
                Previous
              </button>
              <p class="text-sm text-muted-foreground">
                Page {{ currentPage() + 1 }} of {{ totalPages() || 1 }}
              </p>
              <button
                z-button
                zType="outline"
                type="button"
                [zDisabled]="currentPage() + 1 >= totalPages()"
                (click)="goToPage(currentPage() + 1)"
              >
                Next
              </button>
            </nav>
          </section>
        }
      }
    </main>
  `,
})
export class ChallengeListComponent {
  private readonly api = inject(ChallengesApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sonner = inject(ZardSonnerService);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly filters = this.formBuilder.group({
    tag: [''],
    status: ['' as ChallengeStatus | ''],
    minPrize: [null as number | null],
    page: [0],
    size: [12],
  });

  protected readonly statusOptions: readonly StatusOption[] = [
    { value: '', label: 'All statuses' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'PUBLISHED', label: 'Published' },
    { value: 'IN_PROGRESS', label: 'In progress' },
    { value: 'JUDGING', label: 'Judging' },
    { value: 'CLOSED', label: 'Closed' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  protected readonly skeletonItems = [0, 1, 2, 3, 4, 5];

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly challenges = signal<readonly Challenge[]>([]);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly currentPage = signal(0);

  private requestId = 0;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const query = this.fromParams(params);

      if (!this.isCanonical(params, query)) {
        void this.writeQuery(query, true);
        return;
      }

      this.filters.patchValue(query, { emitEvent: false });
      this.load(query);
    });
  }

  protected applyFilters(): void {
    const raw = this.filters.getRawValue();
    const query: ListQuery = {
      tag: raw.tag.trim(),
      status: raw.status,
      minPrize: raw.minPrize,
      page: 0,
      size: raw.size > 0 ? raw.size : 12,
    };
    this.filters.patchValue({ page: 0, size: query.size }, { emitEvent: false });
    void this.writeQuery(query);
  }

  protected resetFilters(): void {
    const query: ListQuery = { tag: '', status: '', minPrize: null, page: 0, size: 12 };
    this.filters.patchValue(query, { emitEvent: false });
    void this.writeQuery(query);
  }

  protected goToPage(page: number): void {
    if (page < 0) {
      return;
    }
    const raw = this.filters.getRawValue();
    const query: ListQuery = {
      tag: raw.tag.trim(),
      status: raw.status,
      minPrize: raw.minPrize,
      page,
      size: raw.size > 0 ? raw.size : 12,
    };
    this.filters.patchValue({ page }, { emitEvent: false });
    void this.writeQuery(query);
  }

  protected retry(): void {
    this.load(this.filters.getRawValue());
  }

  protected openChallenge(challenge: Challenge): void {
    if (challenge.id) {
      void this.router.navigate(['/challenges', challenge.id]);
      return;
    }
    this.sonner.error('This challenge has no id.');
  }

  private load(query: ListQuery): void {
    const params: ChallengeListParams = {
      ...(query.tag ? { tag: query.tag } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.minPrize !== null ? { minPrize: query.minPrize } : {}),
      page: query.page,
      size: query.size,
    };

    this.requestId += 1;
    const request = this.requestId;
    this.state.set('loading');
    this.error.set(null);
    this.challenges.set([]);

    this.api
      .list(params)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          if (request !== this.requestId) {
            return;
          }
          this.challenges.set(page.content);
          this.totalElements.set(page.totalElements);
          this.totalPages.set(page.totalPages);
          this.currentPage.set(page.number);
          this.state.set(page.content.length === 0 ? 'empty' : 'success');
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

  private writeQuery(query: ListQuery, replaceUrl = false): Promise<boolean> {
    return this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl,
      queryParams: {
        tag: query.tag || null,
        status: query.status || null,
        minPrize: query.minPrize !== null ? String(query.minPrize) : null,
        page: String(query.page),
        size: String(query.size),
      },
    });
  }

  private fromParams(params: ParamMap): ListQuery {
    const tag = params.get('tag') ?? '';
    const status = isChallengeStatus(params.get('status'))
      ? (params.get('status') as ChallengeStatus)
      : '';
    const rawPrize = params.get('minPrize');
    const parsedPrize = rawPrize === null || rawPrize === '' ? Number.NaN : Number(rawPrize);
    const minPrize = Number.isFinite(parsedPrize) && parsedPrize >= 0 ? parsedPrize : null;
    const rawPage = Number(params.get('page') ?? '0');
    const rawSize = Number(params.get('size') ?? '12');
    return {
      tag,
      status,
      minPrize,
      page: Number.isInteger(rawPage) && rawPage >= 0 ? rawPage : 0,
      size: Number.isInteger(rawSize) && rawSize > 0 ? rawSize : 12,
    };
  }

  private isCanonical(params: ParamMap, query: ListQuery): boolean {
    return (
      params.get('tag') === (query.tag || null) &&
      params.get('status') === (query.status || null) &&
      params.get('minPrize') === (query.minPrize !== null ? String(query.minPrize) : null) &&
      params.get('page') === String(query.page) &&
      params.get('size') === String(query.size)
    );
  }
}
