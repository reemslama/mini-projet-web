import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideAward,
  lucideBadgeCheck,
  lucideFlame,
  lucideShieldCheck,
  lucideStar,
  lucideTrophy,
} from '@ng-icons/lucide';
import { catchError, of } from 'rxjs';

import { ReputationApi, type Badge, type ReputationProfile } from '@/api-clients/ms6-reputation';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardCardComponent } from '@/shared/components/card';
import {
  AppEmptyStateComponent,
  AppErrorStateComponent,
  AppPageHeaderComponent,
  AppStatCardComponent,
} from '@/shared/ui';

@Component({
  selector: 'app-reputation',
  imports: [
    NgIcon,
    ZardCardComponent,
    AppEmptyStateComponent,
    AppErrorStateComponent,
    AppPageHeaderComponent,
    AppStatCardComponent,
  ],
  template: `
    <app-page-header
      title="Reputation"
      description="Developer reputation profile, score, and earned badges."
    />

    <div class="space-y-6">
      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-lg font-semibold text-foreground">Profile</h2>
          <button
            type="button"
            class="inline-flex items-center rounded-md border border-input px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
            (click)="loadProfile()"
          >
            Refresh
          </button>
        </div>

        @switch (profileState()) {
          @case ('loading') {
            <z-card class="p-5">
              <p class="text-sm text-muted-foreground" aria-live="polite">Loading reputation profile...</p>
            </z-card>
          }
          @case ('error') {
            <app-error-state
              [message]="profileError()?.message ?? 'Unable to load reputation profile.'"
              (retry)="loadProfile()"
            />
          }
          @case ('empty') {
            <app-empty-state
              title="No reputation profile"
              description="No reputation profile was found for this developer."
            />
          }
          @case ('success') {
            @if (profile(); as currentProfile) {
              <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <app-stat-card label="Score" [value]="currentProfile.score ?? 0" />
                <app-stat-card label="Challenges won" [value]="currentProfile.challengesWon ?? 0" />
                <app-stat-card label="Submissions passed" [value]="currentProfile.submissionsPassed ?? 0" />
                <app-stat-card label="Skills" [value]="currentProfile.skills?.length ?? 0" />
              </div>

              <z-card class="p-5">
                <dl class="grid gap-4 md:grid-cols-2 text-sm">
                  <div>
                    <dt class="text-muted-foreground">Developer ID</dt>
                    <dd class="mt-1 font-mono text-xs text-foreground break-all">
                      {{ currentProfile.developerId ?? developerId() }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-muted-foreground">Updated at</dt>
                    <dd class="mt-1 font-mono text-xs text-foreground">
                      {{ currentProfile.updatedAt ?? 'Unknown' }}
                    </dd>
                  </div>
                  <div class="md:col-span-2">
                    <dt class="text-muted-foreground">Skills</dt>
                    <dd class="mt-2">
                      @if (currentProfile.skills?.length) {
                        <div class="flex flex-wrap gap-2">
                          @for (skill of currentProfile.skills; track skill) {
                            <span class="rounded-md border border-border bg-muted/30 px-2 py-1 font-mono text-xs text-foreground">
                              {{ skill }}
                            </span>
                          }
                        </div>
                      } @else {
                        <span class="text-sm text-muted-foreground">No skills recorded.</span>
                      }
                    </dd>
                  </div>
                </dl>
              </z-card>
            }
          }
        }
      </section>

      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-lg font-semibold text-foreground">Badges</h2>
          <button
            type="button"
            class="inline-flex items-center rounded-md border border-input px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
            (click)="loadBadges()"
          >
            Refresh
          </button>
        </div>

        @switch (badgesState()) {
          @case ('loading') {
            <z-card class="p-5">
              <p class="text-sm text-muted-foreground" aria-live="polite">Loading badges...</p>
            </z-card>
          }
          @case ('error') {
            <app-error-state
              [message]="badgesError()?.message ?? 'Unable to load badges.'"
              (retry)="loadBadges()"
            />
          }
          @case ('empty') {
            <app-empty-state
              title="No badges earned"
              description="This developer has not earned badges yet."
            />
          }
          @case ('success') {
            <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              @for (badge of badges(); track badge.id ?? badge.code ?? $index) {
                <z-card class="p-5">
                  <div class="flex items-start gap-3">
                    <div class="rounded-md border border-border bg-muted/30 p-2 text-foreground">
                      <ng-icon [name]="iconForBadge(badge.code)" class="size-5" />
                    </div>
                    <div class="min-w-0">
                      <p class="font-medium text-foreground">{{ badge.label ?? badge.code ?? 'Badge' }}</p>
                      <p class="mt-1 font-mono text-xs text-muted-foreground break-all">
                        {{ badge.code ?? 'Unknown code' }}
                      </p>
                      <p class="mt-2 text-xs text-muted-foreground">
                        Awarded: <span class="font-mono">{{ badge.awardedAt ?? 'Unknown' }}</span>
                      </p>
                    </div>
                  </div>
                </z-card>
              }
            </div>
          }
        }
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    provideIcons({
      lucideAward,
      lucideBadgeCheck,
      lucideFlame,
      lucideShieldCheck,
      lucideStar,
      lucideTrophy,
    }),
  ],
})
export class ReputationComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reputationApi = inject(ReputationApi);

  readonly developerId = signal<string | null>(null);

  readonly profile = signal<ReputationProfile | null>(null);
  readonly profileState = signal<ViewState>('loading');
  readonly profileError = signal<ApiError | null>(null);

  readonly badges = signal<Badge[]>([]);
  readonly badgesState = signal<ViewState>('loading');
  readonly badgesError = signal<ApiError | null>(null);

  private readonly badgeIconMap: Record<string, string> = {
    FIRST_WIN: 'lucideTrophy',
    CHALLENGE_WINNER: 'lucideTrophy',
    TOP_PERFORMER: 'lucideStar',
    VERIFIED: 'lucideBadgeCheck',
    STREAK: 'lucideFlame',
    SECURITY: 'lucideShieldCheck',
  };

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('id');
      this.developerId.set(id);
      if (id) {
        this.loadProfile(id);
        this.loadBadges(id);
      } else {
        this.profileState.set('error');
        this.profileError.set({ status: 0, message: 'Missing developer id in route.' });
        this.badgesState.set('error');
        this.badgesError.set({ status: 0, message: 'Missing developer id in route.' });
      }
    });
  }

  loadProfile(id = this.developerId()): void {
    if (!id) return;
    this.profileState.set('loading');
    this.profileError.set(null);

    this.reputationApi
      .profile(id)
      .pipe(
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, 'Unable to load reputation profile.');
          this.profileError.set(apiError);
          this.profileState.set('error');
          return of(undefined);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result === undefined) return;
        this.profile.set(result);
        this.profileState.set(result ? 'success' : 'empty');
      });
  }

  loadBadges(id = this.developerId()): void {
    if (!id) return;
    this.badgesState.set('loading');
    this.badgesError.set(null);

    this.reputationApi
      .badges(id)
      .pipe(
        catchError((err: unknown) => {
          this.badgesError.set(this.toApiError(err, 'Unable to load badges.'));
          this.badgesState.set('error');
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result === null) return;
        this.badges.set(result);
        this.badgesState.set(result.length === 0 ? 'empty' : 'success');
      });
  }

  iconForBadge(code?: string): string {
    if (!code) return 'lucideAward';
    return this.badgeIconMap[code] ?? 'lucideAward';
  }

  private toApiError(err: unknown, fallback: string): ApiError {
    if (err && typeof err === 'object') {
      const maybe = err as Partial<ApiError> & { error?: { message?: string } };
      const nestedMessage =
        typeof maybe.error === 'object' && maybe.error && 'message' in maybe.error
          ? String((maybe.error as { message?: string }).message ?? '')
          : '';
      return {
        status: typeof maybe.status === 'number' ? maybe.status : 0,
        message:
          typeof maybe.message === 'string' && maybe.message
            ? maybe.message
            : nestedMessage || fallback,
        timestamp: typeof maybe.timestamp === 'string' ? maybe.timestamp : undefined,
        error: typeof maybe.error === 'string' ? maybe.error : undefined,
        path: typeof maybe.path === 'string' ? maybe.path : undefined,
      };
    }
    return { status: 0, message: fallback };
  }
}
