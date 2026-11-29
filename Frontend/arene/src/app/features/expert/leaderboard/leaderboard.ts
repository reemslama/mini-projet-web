import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { firstValueFrom } from 'rxjs';

import { EvaluationApi, type LeaderboardEntry } from '@/api-clients/ms4-evaluation';
import { AuthService } from '@/core/auth/auth.service';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardSonnerService } from '@/shared/components/sonner';
import { ConfirmDialogComponent } from '@/shared/ui/confirm-dialog/confirm-dialog';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state';
import { LeaderboardTableComponent } from '@/shared/ui/leaderboard-table/leaderboard-table';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header';

function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null && 'status' in error && 'message' in error) {
    const candidate = error as Partial<ApiError>;
    if (typeof candidate.status === 'number' && typeof candidate.message === 'string') {
      return { status: candidate.status, message: candidate.message };
    }
  }

  return {
    status: 0,
    message: error instanceof Error ? error.message : 'The leaderboard could not be loaded.',
  };
}

@Component({
  selector: 'app-expert-leaderboard',
  standalone: true,
  imports: [
    ConfirmDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LeaderboardTableComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Leaderboard"
      description="Rankings calculated by the evaluation service."
      [backLink]="'/expert'"
      backLabel="Review queue"
    />

    <div
      role="note"
      class="arena-surface mb-5 border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-muted-foreground"
    >
      <p class="font-medium text-foreground">Contract gap: no display names on rankings</p>
      <p class="mt-1">
        applicantId is the only identity field in the contract. The response has no displayName,
        team name or profile link.
      </p>
    </div>

    @switch (state()) {
      @case ('loading') {
        <app-leaderboard-table [entries]="entries()" [state]="state()" />
      }
      @case ('error') {
        <app-error-state
          [error]="error()"
          title="The leaderboard could not be loaded"
          (retry)="load()"
        />
      }
      @case ('empty') {
        <app-empty-state
          title="No rankings yet"
          message="Rankings appear after evaluations are submitted for this challenge."
        />
      }
      @case ('success') {
        @if (declareError()) {
          <div
            class="mb-4 border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {{ declareError() }}
          </div>
        }

        <app-leaderboard-table
          [entries]="entries()"
          [state]="state()"
          [showDeclare]="canDeclare()"
          [declarePending]="declaring()"
          (declareWinners)="openDeclare()"
        />
      }
    }

    <app-confirm-dialog
      [open]="confirmOpen()"
      title="Declare winners?"
      message="Declaring winners is irreversible and closes the challenge for scoring."
      confirmLabel="Declare winners"
      (confirm)="confirmDeclare()"
      (cancel)="closeDeclare()"
    />
  `,
})
export class ExpertLeaderboardComponent {
  private readonly api = inject(EvaluationApi);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly sonner = inject(ZardSonnerService);

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly entries = signal<LeaderboardEntry[]>([]);
  readonly declaring = signal(false);
  readonly confirmOpen = signal(false);
  readonly declareError = signal<string | null>(null);

  readonly challengeId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('challengeId'),
  );
  readonly canDeclare = computed(() => this.auth.hasRole('EXPERT') || this.auth.hasRole('ADMIN'));

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const challengeId = this.challengeId();
    if (!challengeId) {
      this.error.set({
        status: 0,
        message: 'Missing challengeId query parameter. Open the leaderboard from a challenge link.',
      });
      this.state.set('error');
      return;
    }

    this.state.set('loading');
    this.error.set(null);
    this.declareError.set(null);

    try {
      const entries = await firstValueFrom(this.api.leaderboard(challengeId));
      this.entries.set(entries);
      this.state.set(entries.length ? 'success' : 'empty');
    } catch (unknownError) {
      this.error.set(toApiError(unknownError));
      this.entries.set([]);
      this.state.set('error');
    }
  }

  openDeclare(): void {
    this.confirmOpen.set(true);
  }

  closeDeclare(): void {
    this.confirmOpen.set(false);
  }

  async confirmDeclare(): Promise<void> {
    this.closeDeclare();
    const challengeId = this.challengeId();
    if (!challengeId || !this.canDeclare()) {
      return;
    }

    this.declaring.set(true);
    this.declareError.set(null);

    try {
      const winners = await firstValueFrom(this.api.declareWinners(challengeId));
      this.sonner.success('Winners declared.', {
        description: `${winners.length} winner records returned.`,
      });
      await this.load();
    } catch (unknownError) {
      const apiError = toApiError(unknownError);
      this.declareError.set(
        apiError.status === 409
          ? 'Winners could not be declared. Scoring may be incomplete or the challenge may already be closed.'
          : apiError.message,
      );
      this.sonner.error(apiError.message, { description: 'Winners were not declared.' });
    } finally {
      this.declaring.set(false);
    }
  }
}
