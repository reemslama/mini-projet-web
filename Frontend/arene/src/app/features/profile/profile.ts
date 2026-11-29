import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import { ZardBadgeComponent } from '@/shared/components/badge';
import { ZardSkeletonComponent } from '@/shared/components/skeleton';
import { EmptyStateComponent, ErrorStateComponent, PageHeaderComponent } from '@/shared/ui';

import { ParticipantsApi, type Developer } from '@/api-clients/ms2-participants';
import { ReputationApi, type ReputationProfile } from '@/api-clients/ms6-reputation';
import { AuthService } from '@/core/auth/auth.service';
import type { ApiError, ViewState } from '@/core/models/arena.models';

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

function hasFields(value: object | null | undefined): boolean {
  return value != null && Object.keys(value).length > 0;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ZardBadgeComponent,
    ZardSkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-10">
      <app-page-header
        title="Profile"
        description="Your account details and optional participant data."
      />

      <section class="arena-card p-5" aria-labelledby="account-heading">
        <h2 id="account-heading" class="font-heading text-lg font-semibold">Account</h2>
        @if (auth.user(); as user) {
          <dl class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt class="text-xs font-medium text-muted-foreground">Keycloak id</dt>
              <dd class="arena-mono mt-1 break-all text-sm">{{ user.keycloakId }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-muted-foreground">Display name</dt>
              <dd class="mt-1 text-sm">{{ user.displayName }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-muted-foreground">Email</dt>
              <dd class="mt-1 break-all text-sm">{{ user.email ?? 'Not provided' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-muted-foreground">Roles</dt>
              <dd class="mt-1 flex flex-wrap gap-1.5">
                @for (role of user.roles; track role) {
                  <z-badge zType="secondary" class="arena-mono">{{ role }}</z-badge>
                }
              </dd>
            </div>
          </dl>
        } @else {
          <p class="mt-4 text-sm text-muted-foreground">Sign in to see your account details.</p>
        }
      </section>

      @if (developerId(); as id) {
        <div class="mt-8 grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="participant-heading">
            <h2 id="participant-heading" class="font-heading text-lg font-semibold">
              Participant profile
            </h2>
            <div class="arena-card mt-4 p-5">
              @switch (developerState()) {
                @case ('loading') {
                  <div aria-busy="true" aria-label="Loading participant profile">
                    <z-skeleton class="h-4 w-1/2" />
                    <z-skeleton class="mt-3 h-4 w-3/4" />
                    <z-skeleton class="mt-3 h-4 w-2/3" />
                  </div>
                }
                @case ('error') {
                  <app-error-state
                    [error]="developerError()"
                    title="Participant profile could not be loaded"
                    (retry)="loadDeveloper()"
                  />
                }
                @case ('empty') {
                  <app-empty-state
                    title="No participant profile"
                    message="No developer data was returned for this developerId."
                  />
                }
                @case ('success') {
                  @if (developer(); as participant) {
                    <dl class="grid gap-4">
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Developer id</dt>
                        <dd class="arena-mono mt-1 break-all text-sm">
                          {{ participant.id ?? 'Not provided' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Keycloak id</dt>
                        <dd class="arena-mono mt-1 break-all text-sm">
                          {{ participant.keycloakId }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Display name</dt>
                        <dd class="mt-1 text-sm">{{ participant.displayName }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Email</dt>
                        <dd class="mt-1 break-all text-sm">
                          {{ participant.email ?? 'Not provided' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Skills</dt>
                        <dd class="mt-1 flex flex-wrap gap-1.5">
                          @for (skill of participant.skills ?? []; track skill) {
                            <z-badge zType="secondary">{{ skill }}</z-badge>
                          }
                          @if (!participant.skills?.length) {
                            <span class="text-sm text-muted-foreground">No skills supplied.</span>
                          }
                        </dd>
                      </div>
                      @if (participant.createdAt) {
                        <div>
                          <dt class="text-xs font-medium text-muted-foreground">Created</dt>
                          <dd class="arena-mono mt-1 break-all text-sm">
                            <time [attr.datetime]="participant.createdAt">
                              {{ participant.createdAt }}
                            </time>
                          </dd>
                        </div>
                      }
                    </dl>
                  }
                }
              }
            </div>
          </section>

          <section aria-labelledby="reputation-heading">
            <h2 id="reputation-heading" class="font-heading text-lg font-semibold">Reputation</h2>
            <div class="arena-card mt-4 p-5">
              @switch (reputationState()) {
                @case ('loading') {
                  <div aria-busy="true" aria-label="Loading reputation profile">
                    <z-skeleton class="h-4 w-1/2" />
                    <z-skeleton class="mt-3 h-4 w-3/4" />
                    <z-skeleton class="mt-3 h-4 w-2/3" />
                  </div>
                }
                @case ('error') {
                  <app-error-state
                    [error]="reputationError()"
                    title="Reputation could not be loaded"
                    (retry)="loadReputation()"
                  />
                }
                @case ('empty') {
                  <app-empty-state
                    title="No reputation profile"
                    message="No reputation data was returned for this developerId."
                  />
                }
                @case ('success') {
                  @if (reputation(); as reputation) {
                    <dl class="grid gap-4 sm:grid-cols-2">
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Developer id</dt>
                        <dd class="arena-mono mt-1 break-all text-sm">
                          {{ reputation.developerId ?? 'Not provided' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Score</dt>
                        <dd class="arena-mono mt-1 text-sm">
                          {{ reputation.score ?? 'n/a' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Challenges won</dt>
                        <dd class="arena-mono mt-1 text-sm">
                          {{ reputation.challengesWon ?? 'n/a' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">
                          Submissions passed
                        </dt>
                        <dd class="arena-mono mt-1 text-sm">
                          {{ reputation.submissionsPassed ?? 'n/a' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-xs font-medium text-muted-foreground">Skills</dt>
                        <dd class="mt-1 flex flex-wrap gap-1.5">
                          @for (skill of reputation.skills ?? []; track skill) {
                            <z-badge zType="secondary">{{ skill }}</z-badge>
                          }
                          @if (!reputation.skills?.length) {
                            <span class="text-sm text-muted-foreground">No skills supplied.</span>
                          }
                        </dd>
                      </div>
                      @if (reputation.updatedAt) {
                        <div>
                          <dt class="text-xs font-medium text-muted-foreground">Updated</dt>
                          <dd class="arena-mono mt-1 break-all text-sm">
                            <time [attr.datetime]="reputation.updatedAt">
                              {{ reputation.updatedAt }}
                            </time>
                          </dd>
                        </div>
                      }
                    </dl>
                  }
                }
              }
            </div>
          </section>
        </div>
      } @else {
        <aside role="note" class="arena-card mt-8 p-5">
          <h2 class="font-heading text-sm font-semibold">Participant data</h2>
          <p class="mt-1 text-sm text-muted-foreground">
            Add a developerId query parameter to load participant and reputation data.
          </p>
        </aside>
      }
    </main>
  `,
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  private readonly participantsApi = inject(ParticipantsApi);
  private readonly reputationApi = inject(ReputationApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly developerId = signal<string | null>(null);
  readonly developer = signal<Developer | null>(null);
  readonly reputation = signal<ReputationProfile | null>(null);

  readonly developerState = signal<ViewState>('loading');
  readonly reputationState = signal<ViewState>('loading');
  readonly developerError = signal<ApiError | null>(null);
  readonly reputationError = signal<ApiError | null>(null);

  private developerRequestId = 0;
  private reputationRequestId = 0;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('developerId');
      this.developerId.set(id);
      if (!id) {
        this.developerState.set('empty');
        this.reputationState.set('empty');
        return;
      }
      this.loadDeveloper();
      this.loadReputation();
    });
  }

  protected loadDeveloper(): void {
    const id = this.developerId();
    if (!id) {
      return;
    }
    this.developerRequestId += 1;
    const request = this.developerRequestId;
    this.developerState.set('loading');
    this.developerError.set(null);
    this.developer.set(null);

    this.participantsApi
      .getDeveloper(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (developer) => {
          if (request !== this.developerRequestId) {
            return;
          }
          this.developer.set(developer);
          this.developerState.set(hasFields(developer) ? 'success' : 'empty');
        },
        error: (error: unknown) => {
          if (request !== this.developerRequestId) {
            return;
          }
          this.developerError.set(
            toApiError(error, 'The participant profile could not be loaded.'),
          );
          this.developerState.set('error');
        },
      });
  }

  protected loadReputation(): void {
    const id = this.developerId();
    if (!id) {
      return;
    }
    this.reputationRequestId += 1;
    const request = this.reputationRequestId;
    this.reputationState.set('loading');
    this.reputationError.set(null);
    this.reputation.set(null);

    this.reputationApi
      .profile(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          if (request !== this.reputationRequestId) {
            return;
          }
          this.reputation.set(profile);
          this.reputationState.set(hasFields(profile) ? 'success' : 'empty');
        },
        error: (error: unknown) => {
          if (request !== this.reputationRequestId) {
            return;
          }
          this.reputationError.set(
            toApiError(error, 'The reputation profile could not be loaded.'),
          );
          this.reputationState.set('error');
        },
      });
  }
}
