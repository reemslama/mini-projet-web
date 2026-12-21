import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { CHALLENGES, PAGE_SIZE, type FixtureChallenge } from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiEmptyStateComponent,
  UiInputComponent,
} from '@/shared/ui/kit';

interface AppliedFilters {
  readonly search: string;
  readonly tag: string;
  readonly status: string;
  readonly minPrize: number | null;
}

const STATUS_OPTIONS: readonly string[] = ['Open', 'Judging', 'In progress', 'Draft'];

@Component({
  selector: 'app-challenge-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiEmptyStateComponent,
    UiInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-10">
      <nav aria-label="Breadcrumb" class="text-xs text-muted-foreground">
        <a routerLink="/" class="hover:text-primary">Home</a>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Challenges</span>
      </nav>
      <h1 class="mt-2 text-3xl font-semibold tracking-tight text-foreground">Explore challenges</h1>
      <p class="mt-2 text-sm text-muted-foreground">
        Find a challenge that matches your skills and timeline.
      </p>

      <form
        class="mt-8"
        [formGroup]="filters"
        (ngSubmit)="applyFilters()"
        aria-label="Challenge filters"
      >
        <ui-card>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ui-input
              label="Search"
              type="search"
              formControlName="search"
              placeholder="Title, category or tag"
              autocomplete="off"
            />

            <div class="flex flex-col gap-1.5">
              <label for="filter-tag" class="text-xs font-medium text-foreground">Tag</label>
              <select
                id="filter-tag"
                formControlName="tag"
                class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-colors duration-150 focus:border-primary focus:outline-2 focus:outline-outline"
              >
                <option value="">All tags</option>
                @for (tag of tags; track tag) {
                  <option [value]="tag">{{ tag }}</option>
                }
              </select>
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="filter-status" class="text-xs font-medium text-foreground">Status</label>
              <select
                id="filter-status"
                formControlName="status"
                class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-colors duration-150 focus:border-primary focus:outline-2 focus:outline-outline"
              >
                <option value="">Any status</option>
                @for (status of statusOptions; track status) {
                  <option [value]="status">{{ status }}</option>
                }
              </select>
            </div>

            <ui-input
              label="Min prize (€)"
              type="number"
              formControlName="minPrize"
              [min]="0"
              [step]="100"
              placeholder="Any"
            />
          </div>

          <div class="mt-5 flex flex-wrap items-center gap-2">
            <button uiButton variant="primary" type="submit">Apply filters</button>
            <button uiButton variant="secondary" type="button" (click)="resetFilters()">Reset</button>
          </div>
        </ui-card>
      </form>

      @if (filtered().length === 0) {
        <div class="mt-8">
          <ui-empty-state
            title="No challenges match these filters"
            message="Try a different search, tag, status or minimum prize."
            actionLabel="Reset filters"
            (action)="resetFilters()"
          />
        </div>
      } @else {
        <section class="mt-8" aria-labelledby="results-heading">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 id="results-heading" class="sr-only">Challenge results</h2>
            <p class="text-sm text-muted-foreground" aria-live="polite">
              Showing {{ pageItems().length }} of {{ filtered().length }} challenges
            </p>
            <p class="text-xs text-muted-foreground">
              Page {{ currentPage() }} of {{ totalPages() }}
            </p>
          </div>

          <div class="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            @for (challenge of pageItems(); track challenge.id) {
              <ui-card class="h-full">
                <div class="flex h-full flex-col">
                  <div class="flex items-start justify-between gap-3">
                    <h3 class="text-base font-semibold leading-snug text-foreground">
                      {{ challenge.title }}
                    </h3>
                    <ui-badge [tone]="challenge.statusTone">{{ challenge.status }}</ui-badge>
                  </div>
                  <p class="mt-2 text-sm text-muted-foreground">{{ challenge.summary }}</p>
                  <ul class="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
                    @for (tag of challenge.tags; track tag) {
                      <li
                        class="rounded-full border border-primary/20 bg-soft px-2 py-0.5 text-xs font-medium text-primary-pressed"
                      >
                        {{ tag }}
                      </li>
                    }
                  </ul>
                  <div class="mt-auto pt-4">
                    <a
                      uiButton
                      variant="link"
                      class="text-sm"
                      [routerLink]="['/challenges', challenge.id]"
                    >
                      View details
                    </a>
                  </div>
                </div>
              </ui-card>
            }
          </div>

          <nav
            class="mt-8 flex flex-wrap items-center justify-center gap-2"
            aria-label="Challenge pagination"
          >
            <button
              uiButton
              variant="secondary"
              size="sm"
              type="button"
              [disabled]="currentPage() === 1"
              (click)="goToPage(currentPage() - 1)"
            >
              Previous
            </button>
            @for (page of pages(); track page) {
              <button
                uiButton
                [variant]="page === currentPage() ? 'primary' : 'secondary'"
                size="sm"
                type="button"
                [attr.aria-current]="page === currentPage() ? 'page' : null"
                [attr.aria-label]="'Page ' + page"
                (click)="goToPage(page)"
              >
                {{ page }}
              </button>
            }
            <button
              uiButton
              variant="secondary"
              size="sm"
              type="button"
              [disabled]="currentPage() === totalPages()"
              (click)="goToPage(currentPage() + 1)"
            >
              Next
            </button>
          </nav>
        </section>
      }
    </main>
  `,
})
export class ChallengeListComponent {
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected readonly filters = this.formBuilder.group({
    search: [''],
    tag: [''],
    status: [''],
    minPrize: [''],
  });

  protected readonly statusOptions = STATUS_OPTIONS;

  protected readonly tags: readonly string[] = Array.from(
    new Set(CHALLENGES.flatMap((challenge) => challenge.tags)),
  ).sort();

  protected readonly applied = signal<AppliedFilters>({
    search: '',
    tag: '',
    status: '',
    minPrize: null,
  });

  protected readonly currentPage = signal(1);

  protected readonly filtered = computed<readonly FixtureChallenge[]>(() => {
    const { search, tag, status, minPrize } = this.applied();
    const needle = search.trim().toLowerCase();
    return CHALLENGES.filter((challenge) => {
      if (tag && !challenge.tags.includes(tag)) {
        return false;
      }
      if (status && challenge.status !== status) {
        return false;
      }
      if (minPrize !== null && challenge.prizeValue < minPrize) {
        return false;
      }
      if (needle) {
        const haystack = [challenge.title, challenge.category, ...challenge.tags]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) {
          return false;
        }
      }
      return true;
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)),
  );

  protected readonly pages = computed(() =>
    Array.from({ length: this.totalPages() }, (_, index) => index + 1),
  );

  protected readonly pageItems = computed<readonly FixtureChallenge[]>(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });

  protected applyFilters(): void {
    const raw = this.filters.getRawValue();
    const parsedPrize = raw.minPrize.trim() === '' ? Number.NaN : Number(raw.minPrize);
    const minPrize = Number.isFinite(parsedPrize) && parsedPrize >= 0 ? parsedPrize : null;
    this.applied.set({
      search: raw.search.trim(),
      tag: raw.tag,
      status: raw.status,
      minPrize,
    });
    this.currentPage.set(1);
  }

  protected resetFilters(): void {
    this.filters.reset({ search: '', tag: '', status: '', minPrize: '' });
    this.applied.set({ search: '', tag: '', status: '', minPrize: null });
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }
    this.currentPage.set(page);
  }
}
