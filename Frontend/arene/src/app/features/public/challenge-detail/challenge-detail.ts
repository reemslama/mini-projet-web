import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { ZardButtonComponent } from '@/shared/components/button';
import { ZardSkeletonComponent } from '@/shared/components/skeleton';
import { ZardTabsImports } from '@/shared/components/tabs/tabs.imports';
import {
  DeadlineCountdownComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  PageHeaderComponent,
  StatusBadgeComponent,
} from '@/shared/ui';

import {
  ChallengesApi,
  type AcceptanceCriterion,
  type Challenge,
  type Prize,
} from '@/api-clients/ms1-challenges';
import { ParticipantsApi } from '@/api-clients/ms2-participants';
import { AuthService } from '@/core/auth/auth.service';
import type { ApiError, ViewState } from '@/core/models/arena.models';

type CtaAction = 'register' | 'submit' | 'edit' | 'disabled';

interface Cta {
  readonly action: CtaAction;
  readonly label: string;
  readonly reason: string;
}

function toApiError(error: unknown, fallback: string): ApiError {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as Partial<ApiError>;
    return {
      status: typeof candidate.status === 'number' ? candidate.status : 0,
      message:
        typeof candidate.message === 'string' && candidate.message.length > 0
          ? candidate.message
          : fallback,
      ...(typeof candidate.timestamp === 'string' ? { timestamp: candidate.timestamp } : {}),
      ...(typeof candidate.error === 'string' ? { error: candidate.error } : {}),
      ...(typeof candidate.path === 'string' ? { path: candidate.path } : {}),
    };
  }
  return { status: 0, message: fallback };
}

@Component({
  selector: 'app-challenge-detail',
  standalone: true,
  imports: [
    RouterLink,
    ZardButtonComponent,
    ZardSkeletonComponent,
    ZardTabsImports,
    DeadlineCountdownComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-10">
      @switch (challengeState()) {
        @case ('loading') {
          <div aria-busy="true" aria-label="Loading challenge">
            <z-skeleton class="h-8 w-2/3 max-w-xl" />
            <z-skeleton class="mt-3 h-4 w-1/2 max-w-md" />
            <z-skeleton class="mt-8 h-12 w-full" />
            <z-skeleton class="mt-5 h-72 w-full" />
          </div>
        }
        @case ('error') {
          <app-error-state
            [error]="challengeError()"
            title="Challenge could not be loaded"
            (retry)="loadChallenge()"
          />
        }
        @case ('empty') {
          <app-empty-state
            title="Challenge not found"
            message="No challenge was returned for this id."
            actionLabel="All challenges"
            (action)="backToChallenges()"
          />
        }
        @case ('success') {
          @if (challenge(); as activeChallenge) {
            <app-page-header
              [title]="activeChallenge.title"
              backLink="/challenges"
              backLabel="All challenges"
            >
              <div actions>
                @switch (cta().action) {
                  @case ('register') {
                    <a
                      z-button
                      routerLink="/dev/registrations"
                      [queryParams]="{ challengeId: challengeId() }"
                    >
                      Register
                    </a>
                  }
                  @case ('submit') {
                    <a
                      z-button
                      routerLink="/dev/submissions/new"
                      [queryParams]="{ challengeId: challengeId() }"
                    >
                      Submit
                    </a>
                  }
                  @case ('edit') {
                    <a z-button [routerLink]="['/company/challenges', challengeId(), 'edit']">
                      Edit
                    </a>
                  }
                  @case ('disabled') {
                    <button z-button type="button" zDisabled [title]="cta().reason">
                      {{ cta().label }}
                    </button>
                  }
                }
              </div>
            </app-page-header>

            <div class="mt-2 flex flex-wrap items-center gap-3">
              @if (activeChallenge.status; as status) {
                <app-status-badge kind="challenge" [value]="status" size="md" />
              }
              <span class="arena-mono break-all text-xs text-muted-foreground">
                {{ activeChallenge.enterpriseId }}
              </span>
              <app-deadline-countdown [deadline]="activeChallenge.deadline" />
            </div>

            <div class="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
              <z-tab-group class="min-w-0">
                <z-tab label="Overview">
                  <div class="flex flex-col gap-4 pr-1">
                    <h2 class="font-heading text-lg font-semibold">Overview</h2>
                    <p class="whitespace-pre-line leading-relaxed text-muted-foreground">
                      {{ activeChallenge.description }}
                    </p>
                    @if (activeChallenge.createdAt) {
                      <p class="text-xs text-muted-foreground">
                        Created:
                        <time class="arena-mono" [attr.datetime]="activeChallenge.createdAt">
                          {{ activeChallenge.createdAt }}
                        </time>
                      </p>
                    }
                    @if (activeChallenge.publishedAt) {
                      <p class="text-xs text-muted-foreground">
                        Published:
                        <time class="arena-mono" [attr.datetime]="activeChallenge.publishedAt">
                          {{ activeChallenge.publishedAt }}
                        </time>
                      </p>
                    }
                  </div>
                </z-tab>

                <z-tab label="Requirements">
                  <div class="flex flex-col gap-4 pr-1">
                    <h2 class="font-heading text-lg font-semibold">Requirements</h2>
                    <dl class="grid gap-4 sm:grid-cols-2">
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Enterprise id</dt>
                        <dd class="arena-mono mt-1 break-all text-sm">
                          {{ activeChallenge.enterpriseId }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Deadline</dt>
                        <dd class="arena-mono mt-1 text-sm">
                          <time [attr.datetime]="activeChallenge.deadline">
                            {{ activeChallenge.deadline }}
                          </time>
                        </dd>
                      </div>
                    </dl>
                    <div>
                      <h3 class="text-xs font-medium text-muted-foreground">Tags</h3>
                      @let tags = activeChallenge.tags ?? [];
                      @if (tags.length) {
                        <ul class="mt-2 flex flex-wrap gap-2">
                          @for (tag of tags; track tag) {
                            <li class="arena-surface rounded px-2 py-1 text-xs">{{ tag }}</li>
                          }
                        </ul>
                      } @else {
                        <p class="mt-2 text-sm text-muted-foreground">No tags supplied.</p>
                      }
                    </div>
                  </div>
                </z-tab>

                <z-tab label="Acceptance criteria">
                  <div class="flex flex-col gap-4 pr-1">
                    <h2 class="font-heading text-lg font-semibold">Acceptance criteria</h2>
                    @switch (criteriaState()) {
                      @case ('loading') {
                        <div aria-busy="true" aria-label="Loading acceptance criteria">
                          <z-skeleton class="h-16 w-full" />
                          <z-skeleton class="mt-3 h-16 w-full" />
                        </div>
                      }
                      @case ('error') {
                        <app-error-state
                          [error]="criteriaError()"
                          title="Acceptance criteria could not be loaded"
                          (retry)="loadCriteria()"
                        />
                      }
                      @case ('empty') {
                        <app-empty-state
                          title="No acceptance criteria"
                          message="This challenge has no criteria in the contract."
                        />
                      }
                      @case ('success') {
                        <ol class="flex flex-col gap-3">
                          @for (criterion of criteria(); track criterion.id) {
                            <li class="arena-card p-4">
                              <p class="text-sm font-medium">{{ criterion.description }}</p>
                              <p class="mt-1 text-xs text-muted-foreground">
                                Weight: <span class="arena-mono">{{ criterion.weight }}</span>
                              </p>
                              @if (criterion.testCommand) {
                                <code
                                  class="arena-mono mt-2 block break-all rounded bg-muted p-2 text-xs"
                                >
                                  {{ criterion.testCommand }}
                                </code>
                              }
                            </li>
                          }
                        </ol>
                      }
                    }
                  </div>
                </z-tab>

                <z-tab label="Prizes">
                  <div class="flex flex-col gap-3 pr-1">
                    <h2 class="font-heading text-lg font-semibold">Prizes</h2>
                    <p class="text-sm text-muted-foreground">
                      The ranked prizes are shown in the podium. On small screens the podium appears
                      below these tabs.
                    </p>
                    @if (prizeState() === 'success') {
                      <ul class="flex flex-col gap-2">
                        @for (prize of podiumPrizes(); track prize.rank) {
                          <li
                            class="arena-card flex items-center justify-between gap-3 p-3 text-sm"
                          >
                            <span>Rank {{ prize.rank }}</span>
                            <span class="arena-mono">
                              {{ prize.amount }} {{ prize.currency }}
                            </span>
                          </li>
                        }
                      </ul>
                    }
                  </div>
                </z-tab>
              </z-tab-group>

              <aside class="h-fit" aria-labelledby="podium-heading">
                <h2 id="podium-heading" class="font-heading text-lg font-semibold">Prize podium</h2>
                <div class="mt-4">
                  @switch (prizeState()) {
                    @case ('loading') {
                      <div aria-busy="true" aria-label="Loading prizes">
                        <z-skeleton class="h-20 w-full" />
                        <z-skeleton class="mt-3 h-20 w-full" />
                        <z-skeleton class="mt-3 h-20 w-full" />
                      </div>
                    }
                    @case ('error') {
                      <app-error-state
                        [error]="prizeError()"
                        title="Prizes could not be loaded"
                        (retry)="loadPrizes()"
                      />
                    }
                    @case ('empty') {
                      <app-empty-state
                        title="No prizes published"
                        message="No ranked prizes were returned for this challenge."
                      />
                    }
                    @case ('success') {
                      <ol class="flex flex-col gap-3">
                        @for (prize of podiumPrizes(); track prize.rank) {
                          <li class="arena-card flex items-center justify-between gap-3 p-4">
                            <span class="font-heading text-lg font-semibold">
                              {{ prize.rank }}
                            </span>
                            <span class="arena-mono text-sm">
                              {{ prize.amount }} {{ prize.currency }}
                            </span>
                          </li>
                        }
                      </ol>
                    }
                  }
                </div>
              </aside>
            </div>
          }
        }
      }
    </main>
  `,
})
export class ChallengeDetailComponent {
  private readonly challengesApi = inject(ChallengesApi);
  private readonly participantsApi = inject(ParticipantsApi);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly challengeId = signal<string | null>(null);
  readonly challenge = signal<Challenge | null>(null);
  readonly criteria = signal<readonly AcceptanceCriterion[]>([]);
  readonly prizes = signal<readonly Prize[]>([]);

  readonly challengeState = signal<ViewState>('loading');
  readonly criteriaState = signal<ViewState>('loading');
  readonly prizeState = signal<ViewState>('loading');
  readonly registrationState = signal<ViewState>('loading');

  readonly challengeError = signal<ApiError | null>(null);
  readonly criteriaError = signal<ApiError | null>(null);
  readonly prizeError = signal<ApiError | null>(null);
  readonly registrationError = signal<ApiError | null>(null);

  readonly isRegistered = signal(false);
  readonly now = signal(Date.now());

  protected readonly podiumPrizes = computed(() =>
    [...this.prizes()]
      .filter((prize) => prize.rank >= 1 && prize.rank <= 3)
      .sort((left, right) => left.rank - right.rank)
      .slice(0, 3),
  );

  protected readonly cta = computed<Cta>(() => {
    const challenge = this.challenge();
    const id = this.challengeId();
    const user = this.auth.user();

    if (!challenge || !id || !user) {
      return { action: 'disabled', label: 'Unavailable', reason: 'Sign in to use this action.' };
    }

    const deadline = new Date(challenge.deadline).getTime();
    const beforeDeadline = Number.isFinite(deadline) && deadline > this.now();
    const isDeveloper = this.auth.hasRole('DEVELOPER');
    const isCompany = this.auth.hasRole('COMPANY');
    const status = challenge.status;

    if (status === 'CANCELLED' || status === 'CLOSED' || status === 'JUDGING') {
      return {
        action: 'disabled',
        label: 'Unavailable',
        reason: 'This challenge is not accepting registrations or submissions.',
      };
    }

    if (isCompany && status === 'DRAFT') {
      return { action: 'edit', label: 'Edit', reason: '' };
    }

    if (isDeveloper && (status === 'PUBLISHED' || status === 'IN_PROGRESS')) {
      if (this.isRegistered() && beforeDeadline) {
        return { action: 'submit', label: 'Submit', reason: '' };
      }
      if (!beforeDeadline) {
        return {
          action: 'disabled',
          label: 'Unavailable',
          reason: 'The deadline has passed. Submissions are closed.',
        };
      }
      if (status === 'PUBLISHED') {
        return { action: 'register', label: 'Register', reason: '' };
      }
      if (this.registrationState() === 'error') {
        return {
          action: 'disabled',
          label: 'Unavailable',
          reason: 'Registration status could not be loaded. Try again.',
        };
      }
      return {
        action: 'disabled',
        label: 'Unavailable',
        reason: 'Submit is available to developers registered for this challenge.',
      };
    }

    if (isCompany) {
      return {
        action: 'disabled',
        label: 'Unavailable',
        reason: 'Only draft challenges can be edited.',
      };
    }

    return {
      action: 'disabled',
      label: 'Unavailable',
      reason: 'Your role cannot use this challenge action.',
    };
  });

  private challengeRequestId = 0;
  private criteriaRequestId = 0;
  private prizeRequestId = 0;
  private registrationRequestId = 0;

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 30_000);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      this.challengeId.set(id);
      if (!id) {
        this.challengeState.set('empty');
        this.criteriaState.set('empty');
        this.prizeState.set('empty');
        this.registrationState.set('empty');
        return;
      }
      this.loadChallenge();
      this.loadCriteria();
      this.loadPrizes();
      this.loadRegistration();
    });
  }

  protected loadChallenge(): void {
    const id = this.challengeId();
    if (!id) {
      return;
    }
    this.challengeRequestId += 1;
    const request = this.challengeRequestId;
    this.challengeState.set('loading');
    this.challengeError.set(null);
    this.challenge.set(null);

    this.challengesApi
      .get(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (challenge) => {
          if (request !== this.challengeRequestId) {
            return;
          }
          this.challenge.set(challenge);
          this.challengeState.set(challenge.title ? 'success' : 'empty');
        },
        error: (error: unknown) => {
          if (request !== this.challengeRequestId) {
            return;
          }
          this.challengeError.set(toApiError(error, 'The challenge could not be loaded.'));
          this.challengeState.set('error');
        },
      });
  }

  protected loadCriteria(): void {
    const id = this.challengeId();
    if (!id) {
      return;
    }
    this.criteriaRequestId += 1;
    const request = this.criteriaRequestId;
    this.criteriaState.set('loading');
    this.criteriaError.set(null);
    this.criteria.set([]);

    this.challengesApi
      .criteria(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (criteria) => {
          if (request !== this.criteriaRequestId) {
            return;
          }
          this.criteria.set(criteria);
          this.criteriaState.set(criteria.length === 0 ? 'empty' : 'success');
        },
        error: (error: unknown) => {
          if (request !== this.criteriaRequestId) {
            return;
          }
          this.criteriaError.set(toApiError(error, 'The criteria could not be loaded.'));
          this.criteriaState.set('error');
        },
      });
  }

  protected loadPrizes(): void {
    const id = this.challengeId();
    if (!id) {
      return;
    }
    this.prizeRequestId += 1;
    const request = this.prizeRequestId;
    this.prizeState.set('loading');
    this.prizeError.set(null);
    this.prizes.set([]);

    this.challengesApi
      .prizes(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (prizes) => {
          if (request !== this.prizeRequestId) {
            return;
          }
          this.prizes.set(prizes);
          this.prizeState.set(prizes.length === 0 ? 'empty' : 'success');
        },
        error: (error: unknown) => {
          if (request !== this.prizeRequestId) {
            return;
          }
          this.prizeError.set(toApiError(error, 'The prizes could not be loaded.'));
          this.prizeState.set('error');
        },
      });
  }

  private loadRegistration(): void {
    const id = this.challengeId();
    this.registrationRequestId += 1;
    const request = this.registrationRequestId;
    this.registrationState.set('loading');
    this.registrationError.set(null);
    this.isRegistered.set(false);

    if (!id || !this.auth.hasRole('DEVELOPER')) {
      this.registrationState.set('empty');
      return;
    }

    const keycloakId = this.auth.user()?.keycloakId;
    if (!keycloakId) {
      this.registrationState.set('error');
      return;
    }

    this.participantsApi
      .listApplications(id)
      .pipe(
        switchMap((applications) => {
          const candidates = applications.filter(
            (application) =>
              application.applicantType === 'DEVELOPER' &&
              (application.status === undefined ||
                application.status === 'PENDING' ||
                application.status === 'ACCEPTED'),
          );
          if (candidates.length === 0) {
            return of(false);
          }
          return forkJoin(
            candidates.map((application) =>
              this.participantsApi.getDeveloper(application.applicantId).pipe(
                map((developer) => developer.keycloakId === keycloakId),
                catchError(() => of(false)),
              ),
            ),
          ).pipe(map((matches) => matches.some(Boolean)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (registered) => {
          if (request !== this.registrationRequestId) {
            return;
          }
          this.isRegistered.set(registered);
          this.registrationState.set(registered ? 'success' : 'empty');
        },
        error: (error: unknown) => {
          if (request !== this.registrationRequestId) {
            return;
          }
          this.registrationError.set(toApiError(error, 'Registration status could not be loaded.'));
          this.registrationState.set('error');
        },
      });
  }

  protected backToChallenges(): void {
    void this.router.navigate(['/challenges']);
  }
}
