import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  merge,
  of,
  switchMap,
  timer,
} from 'rxjs';

import { SubmissionsApi, type Submission, type Verdict } from '@/api-clients/ms3-submissions';
import {
  VerificationApi,
  type SimilarityReport,
  type Verification,
} from '@/api-clients/ms5-verification';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardSonnerService } from '@/shared/components/sonner';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardCardComponent } from '@/shared/components/card';
import {
  AppErrorStateComponent,
  AppPageHeaderComponent,
  AppRepoLinkComponent,
  AppStatusBadgeComponent,
  AppVerificationPanelComponent,
} from '@/shared/ui';

@Component({
  selector: 'app-developer-submission-detail',
  imports: [
    ZardButtonComponent,
    ZardCardComponent,
    AppErrorStateComponent,
    AppPageHeaderComponent,
    AppRepoLinkComponent,
    AppStatusBadgeComponent,
    AppVerificationPanelComponent,
  ],
  template: `
    <app-page-header
      title="Submission detail"
      description="Review submission status, verdict, and verification results."
    />

    <div class="space-y-6">
      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-lg font-semibold text-foreground">Submission</h2>
          <button z-button zType="outline" type="button" (click)="loadSubmission()">
            Refresh
          </button>
        </div>

        @switch (submissionState()) {
          @case ('loading') {
            <z-card class="p-5">
              <p class="text-sm text-muted-foreground" aria-live="polite">
                Loading submission...
              </p>
            </z-card>
          }
          @case ('error') {
            <app-error-state
              [message]="submissionError()?.message ?? 'Unable to load submission.'"
              (retry)="loadSubmission()"
            />
          }
          @case ('empty') {
            <z-card class="p-5">
              <p class="text-sm text-muted-foreground">Submission not found.</p>
            </z-card>
          }
          @case ('success') {
            @if (submission(); as current) {
              <z-card class="p-5">
                <div class="grid gap-4 md:grid-cols-2">
                  <div>
                    <p class="text-sm text-muted-foreground">Submission ID</p>
                    <p class="mt-1 font-mono text-xs text-foreground break-all">{{ current.id }}</p>
                  </div>
                  <div>
                    <p class="text-sm text-muted-foreground">Status</p>
                    <div class="mt-1">
                      <app-status-badge kind="submission" [value]="current.status ?? 'DRAFT'" />
                    </div>
                  </div>
                  <div>
                    <p class="text-sm text-muted-foreground">Challenge ID</p>
                    <p class="mt-1 font-mono text-xs text-foreground break-all">{{ current.challengeId }}</p>
                  </div>
                  <div>
                    <p class="text-sm text-muted-foreground">Applicant ID</p>
                    <p class="mt-1 font-mono text-xs text-foreground break-all">{{ current.applicantId }}</p>
                  </div>
                  <div class="md:col-span-2">
                    <p class="text-sm text-muted-foreground">Repository</p>
                    <div class="mt-2">
                      <app-repo-link
                        [repoUrl]="current.repoUrl"
                        [branch]="current.branch"
                        [commitSha]="current.commitSha ?? null"
                      />
                    </div>
                  </div>
                  <div>
                    <p class="text-sm text-muted-foreground">Submitted at</p>
                    <p class="mt-1 text-sm text-foreground">{{ current.submittedAt ?? 'Not submitted' }}</p>
                  </div>
                </div>
              </z-card>
            }
          }
        }
      </section>

      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-lg font-semibold text-foreground">Verdict</h2>
          <button z-button zType="outline" type="button" (click)="loadVerdict()">
            Refresh
          </button>
        </div>

        @switch (verdictState()) {
          @case ('loading') {
            <z-card class="p-5">
              <p class="text-sm text-muted-foreground" aria-live="polite">Loading verdict...</p>
            </z-card>
          }
          @case ('error') {
            <app-error-state
              [message]="verdictError()?.message ?? 'Unable to load verdict.'"
              (retry)="loadVerdict()"
            />
          }
          @case ('empty') {
            <z-card class="p-5">
              <p class="text-sm text-muted-foreground">
                No verdict is available for this submission yet.
              </p>
            </z-card>
          }
          @case ('success') {
            @if (verdict(); as currentVerdict) {
              <z-card class="p-5">
                <dl class="grid gap-4 md:grid-cols-4 text-sm">
                  <div>
                    <dt class="text-muted-foreground">Result</dt>
                    <dd class="mt-1 font-medium text-foreground">{{ currentVerdict.result ?? 'Pending' }}</dd>
                  </div>
                  <div>
                    <dt class="text-muted-foreground">Passed</dt>
                    <dd class="mt-1 text-foreground">{{ currentVerdict.passed ?? 0 }}</dd>
                  </div>
                  <div>
                    <dt class="text-muted-foreground">Failed</dt>
                    <dd class="mt-1 text-foreground">{{ currentVerdict.failed ?? 0 }}</dd>
                  </div>
                  <div>
                    <dt class="text-muted-foreground">Total</dt>
                    <dd class="mt-1 text-foreground">{{ currentVerdict.total ?? 0 }}</dd>
                  </div>
                </dl>
              </z-card>
            }
          }
        }
      </section>

      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-lg font-semibold text-foreground">Verification</h2>
          @if (verificationId()) {
            <button z-button zType="outline" type="button" (click)="refreshVerification()">
              Refresh
            </button>
          }
        </div>

        @if (!verificationId()) {
          <z-card class="border-dashed p-5">
            <p class="text-sm font-medium text-foreground">Verification id required</p>
            <p class="mt-2 text-sm text-muted-foreground">
              Verification id is not part of the submission contract. Add it from the verification
              notification as a <span class="font-mono">verificationId</span> query parameter to
              load live verification status.
            </p>
          </z-card>
        } @else {
          <p class="sr-only" aria-live="polite">{{ verificationLiveMessage() }}</p>
          <app-verification-panel
            [verification]="verification()"
            [verdict]="verdict()"
            [similarity]="similarity()"
            [state]="verificationState()"
            [logs]="logs()"
            [logState]="logState()"
            (refresh)="refreshVerification()"
            (loadLogs)="loadLogs()"
          />
        }
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubmissionDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly submissionsApi = inject(SubmissionsApi);
  private readonly verificationApi = inject(VerificationApi);
  private readonly sonner = inject(ZardSonnerService);

  private readonly refreshVerification$ = new Subject<void>();

  readonly submissionId = signal<string | null>(null);
  readonly verificationId = signal<string | null>(null);

  readonly submission = signal<Submission | null>(null);
  readonly submissionState = signal<ViewState>('loading');
  readonly submissionError = signal<ApiError | null>(null);

  readonly verdict = signal<Verdict | null>(null);
  readonly verdictState = signal<ViewState>('loading');
  readonly verdictError = signal<ApiError | null>(null);

  readonly verification = signal<Verification | null>(null);
  readonly verificationState = signal<ViewState>('loading');
  readonly verificationError = signal<ApiError | null>(null);
  readonly verificationLiveMessage = signal('Verification status not loaded.');

  readonly logs = signal<string | null>(null);
  readonly logState = signal<ViewState>('empty');

  readonly similarity = signal<SimilarityReport | null>(null);
  private verificationPollingActive = false;

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      this.submissionId.set(id);
      if (id) {
        this.loadSubmission(id);
        this.loadVerdict(id);
        this.loadSimilarity(id);
      } else {
        this.submission.set(null);
        this.submissionState.set('error');
        this.submissionError.set({ status: 0, message: 'Missing submission id in route.' });
        this.verdict.set(null);
        this.verdictState.set('error');
        this.verdictError.set({ status: 0, message: 'Missing submission id in route.' });
      }
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const verificationId = params.get('verificationId');
      this.verificationId.set(verificationId);
      this.logs.set(null);
      this.logState.set('empty');
      this.verification.set(null);
      this.verificationError.set(null);
      this.verificationPollingActive = !!verificationId;
      if (verificationId) {
        this.verificationState.set('loading');
        this.verificationLiveMessage.set('Loading verification status.');
        this.refreshVerification$.next();
      } else {
        this.verificationState.set('loading');
        this.verificationLiveMessage.set('Verification id is missing.');
      }
    });

    merge(timer(0, 4000), this.refreshVerification$)
      .pipe(
        switchMap(() => {
          const verificationId = this.verificationId();
          if (!verificationId || !this.verificationPollingActive) {
            return EMPTY;
          }
          return this.verificationApi.get(verificationId).pipe(
            catchError((err: unknown) => {
              const apiError = this.toApiError(err, 'Unable to load verification.');
              this.verificationError.set(apiError);
              this.verificationState.set('error');
              this.verificationLiveMessage.set(apiError.message);
              this.verificationPollingActive = false;
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.verification.set(result);
        this.verificationState.set('success');
        const status = result.status ?? 'UNKNOWN';
        this.verificationLiveMessage.set(`Verification status: ${status}.`);
        if (status === 'COMPLETED' || status === 'ERROR') {
          this.verificationPollingActive = false;
        }
      });
  }

  loadSubmission(id = this.submissionId()): void {
    if (!id) return;
    this.submissionState.set('loading');
    this.submissionError.set(null);

    this.submissionsApi
      .get(id)
      .pipe(
        catchError((err: unknown) => {
          this.submissionError.set(this.toApiError(err, 'Unable to load submission.'));
          this.submissionState.set('error');
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result === null) return;
        this.submission.set(result);
        this.submissionState.set(result ? 'success' : 'empty');
      });
  }

  loadVerdict(id = this.submissionId()): void {
    if (!id) return;
    this.verdictState.set('loading');
    this.verdictError.set(null);

    this.submissionsApi
      .getVerdict(id)
      .pipe(
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, 'Unable to load verdict.');
          if (apiError.status === 404) {
            this.verdict.set(null);
            this.verdictState.set('empty');
            return of(undefined);
          }
          this.verdictError.set(apiError);
          this.verdictState.set('error');
          return of(undefined);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result === undefined) return;
        this.verdict.set(result);
        this.verdictState.set(result ? 'success' : 'empty');
      });
  }

  refreshVerification(): void {
    const verificationId = this.verificationId();
    if (!verificationId) return;
    if (!this.verificationPollingActive) {
      this.fetchVerificationOnce(verificationId);
      return;
    }
    this.refreshVerification$.next();
  }

  loadLogs(): void {
    const verificationId = this.verificationId();
    if (!verificationId) return;

    this.logState.set('loading');
    this.verificationApi
      .logs(verificationId)
      .pipe(
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, 'Unable to load verification logs.');
          this.logState.set('error');
          this.sonner.error(apiError.message);
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result === null) return;
        const value = typeof result === 'string' ? result : '';
        this.logs.set(value);
        this.logState.set(value.trim().length > 0 ? 'success' : 'empty');
      });
  }

  private fetchVerificationOnce(verificationId: string): void {
    this.verificationState.set('loading');
    this.verificationLiveMessage.set('Refreshing verification status.');
    this.verificationApi
      .get(verificationId)
      .pipe(
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, 'Unable to load verification.');
          this.verificationError.set(apiError);
          this.verificationState.set('error');
          this.verificationLiveMessage.set(apiError.message);
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result === null) return;
        this.verification.set(result);
        this.verificationState.set('success');
        const status = result.status ?? 'UNKNOWN';
        this.verificationLiveMessage.set(`Verification status: ${status}.`);
      });
  }

  private loadSimilarity(submissionId: string): void {
    this.verificationApi
      .getSimilarity(submissionId)
      .pipe(
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, '');
          if (apiError.status === 404) {
            this.similarity.set(null);
            return of(undefined);
          }
          this.similarity.set(null);
          return of(undefined);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result === undefined) return;
        this.similarity.set(result);
      });
  }

  private toApiError(err: unknown, fallback: string): ApiError {
    if (err && typeof err === 'object') {
      const maybe = err as Partial<ApiError> & { error?: { message?: string }; status?: number };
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
