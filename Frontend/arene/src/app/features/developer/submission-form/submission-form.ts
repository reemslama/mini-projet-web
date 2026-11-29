import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, of, switchMap } from 'rxjs';

import { SubmissionsApi, type Submission } from '@/api-clients/ms3-submissions';
import type { ApiError } from '@/core/models/arena.models';
import { ZardSonnerService } from '@/shared/components/sonner';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardCardComponent } from '@/shared/components/card';
import { ZardInputComponent } from '@/shared/components/input';
import { AppPageHeaderComponent, AppStatusBadgeComponent } from '@/shared/ui';

const GITHUB_REPO_PATTERN = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/;

@Component({
  selector: 'app-developer-submission-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    AppPageHeaderComponent,
    AppStatusBadgeComponent,
  ],
  template: `
    <app-page-header
      title="New submission"
      description="Create and submit your solution for a challenge."
    />

    <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
      <z-card class="p-5">
        <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
          <div class="space-y-2">
            <label class="text-sm font-medium text-foreground" for="challengeId">
              Challenge ID
            </label>
            <input
              z-input
              id="challengeId"
              type="text"
              formControlName="challengeId"
              class="w-full"
              placeholder="Challenge UUID"
            />
            @if (form.controls.challengeId.touched && form.controls.challengeId.hasError('required')) {
              <p class="text-xs text-destructive">Challenge ID is required.</p>
            }
          </div>

          <div class="space-y-2">
            <label class="text-sm font-medium text-foreground" for="applicantId">
              Applicant ID
            </label>
            <input
              z-input
              id="applicantId"
              type="text"
              formControlName="applicantId"
              class="w-full"
              placeholder="Developer or team UUID"
            />
            @if (form.controls.applicantId.touched && form.controls.applicantId.hasError('required')) {
              <p class="text-xs text-destructive">Applicant ID is required.</p>
            }
          </div>

          <div class="space-y-2">
            <label class="text-sm font-medium text-foreground" for="repoUrl">
              Repository URL
            </label>
            <input
              z-input
              id="repoUrl"
              type="url"
              formControlName="repoUrl"
              class="w-full"
              placeholder="https://github.com/owner/repo"
            />
            @if (form.controls.repoUrl.touched && form.controls.repoUrl.hasError('required')) {
              <p class="text-xs text-destructive">Repository URL is required.</p>
            } @else if (form.controls.repoUrl.touched && form.controls.repoUrl.hasError('pattern')) {
              <p class="text-xs text-destructive">
                Enter a public GitHub repository URL like https://github.com/owner/repo.
              </p>
            }
          </div>

          <div class="space-y-2">
            <label class="text-sm font-medium text-foreground" for="branch">Branch</label>
            <input
              z-input
              id="branch"
              type="text"
              formControlName="branch"
              class="w-full"
              placeholder="main"
            />
            @if (form.controls.branch.touched && form.controls.branch.hasError('required')) {
              <p class="text-xs text-destructive">Branch is required.</p>
            }
          </div>

          @if (missingChallengeId()) {
            <p class="text-sm text-destructive">
              The challengeId query parameter is required to create a submission.
            </p>
          }

          @if (submitError()) {
            <div class="rounded-md border border-destructive/30 bg-destructive/5 p-3">
              <p class="text-sm text-destructive">{{ submitError() }}</p>
            </div>
          }

          <button
            z-button
            type="submit"
            [zDisabled]="submitting() || missingChallengeId()"
            [zLoading]="submitting()"
          >
            Create and submit
          </button>
        </form>
      </z-card>

      <section class="space-y-4">
        <z-card class="p-5">
          <h2 class="text-lg font-semibold text-foreground">Submission result</h2>
          @if (createdSubmission(); as submission) {
            <div class="mt-4 space-y-4 text-sm">
              <div>
                <p class="text-muted-foreground">Status</p>
                <div class="mt-1">
                  <app-status-badge kind="submission" [value]="submission.status ?? 'SUBMITTED'" />
                </div>
              </div>
              <div>
                <p class="text-muted-foreground">Frozen commit</p>
                <p class="mt-1 font-mono text-xs text-foreground break-all">
                  {{ submission.commitSha ?? 'Commit SHA not returned' }}
                </p>
              </div>
              <div>
                <p class="text-muted-foreground">Submission ID</p>
                <p class="mt-1 font-mono text-xs text-foreground break-all">
                  {{ submission.id }}
                </p>
              </div>
              @if (submission.id) {
                <a
                  z-button
                  zType="outline"
                  [routerLink]="['/dev/submissions', submission.id]"
                >
                  View submission
                </a>
              }
            </div>
          } @else {
            <p class="mt-3 text-sm text-muted-foreground">
              After a successful submission, the frozen commit SHA and submission link will appear
              here.
            </p>
          }
        </z-card>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubmissionFormComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly submissionsApi = inject(SubmissionsApi);
  private readonly sonner = inject(ZardSonnerService);

  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);
  readonly createdSubmission = signal<Submission | null>(null);
  readonly missingChallengeId = signal(false);

  readonly form = new FormGroup({
    challengeId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    applicantId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    repoUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(GITHUB_REPO_PATTERN)],
    }),
    branch: new FormControl('main', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const challengeId = params.get('challengeId');
      if (challengeId) {
        this.form.controls.challengeId.setValue(challengeId);
        this.missingChallengeId.set(false);
      } else {
        this.missingChallengeId.set(true);
      }
    });
  }

  submit(): void {
    this.submitError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.form.controls.challengeId.value.trim()) {
      this.missingChallengeId.set(true);
      return;
    }

    const raw = this.form.getRawValue();
    const body = {
      challengeId: raw.challengeId.trim(),
      applicantId: raw.applicantId.trim(),
      repoUrl: raw.repoUrl.trim(),
      branch: raw.branch.trim() || 'main',
    };

    this.submitting.set(true);

    this.submissionsApi
      .create(body)
      .pipe(
        switchMap((created) => {
          if (!created.id) {
            this.submitError.set('Submission was created but no id was returned.');
            this.sonner.error('Submission was created but no id was returned.');
            return of(null);
          }
          return this.submissionsApi.submit(created.id).pipe(
            catchError((err: unknown) => {
              const apiError = this.toApiError(err, 'Unable to submit the created submission.');
              this.submitError.set(apiError.message);
              this.sonner.error(apiError.message);
              this.createdSubmission.set(created);
              return of(null);
            }),
          );
        }),
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, 'Unable to create submission.');
          this.submitError.set(apiError.message);
          this.sonner.error(apiError.message);
          return of(null);
        }),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe((result) => {
        if (result === null) {
          return;
        }
        this.createdSubmission.set(result);
        this.sonner.success('Submission created and submitted.');
      });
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
