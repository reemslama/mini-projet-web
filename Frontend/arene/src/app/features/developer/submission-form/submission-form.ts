import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';

import { CHALLENGES } from '@/core/data/arena-fixtures';
import {
  UiButtonComponent,
  UiCardComponent,
  UiCheckboxComponent,
  UiInputComponent,
  UiNoticeComponent,
} from '@/shared/ui/kit';

const PUBLIC_REPO_HOSTS = new Set(['github.com', 'gitlab.com', 'bitbucket.org']);

function validatePublicRepoUrl(control: AbstractControl): ValidationErrors | null {
  const raw = typeof control.value === 'string' ? control.value.trim() : '';
  if (!raw) {
    return { required: true };
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { repoUrl: true };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { repoUrl: true };
  }
  if (!PUBLIC_REPO_HOSTS.has(parsed.hostname.toLowerCase())) {
    return { repoUrl: true };
  }
  const segments = parsed.pathname.split('/').filter((segment) => segment.length > 0);
  if (segments.length < 2) {
    return { repoUrl: true };
  }
  return null;
}

@Component({
  selector: 'app-developer-submission-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiButtonComponent,
    UiCardComponent,
    UiCheckboxComponent,
    UiInputComponent,
    UiNoticeComponent,
  ],
  template: `
    <header>
      <p class="text-xs font-medium text-secondary-text">
        <a routerLink="/dev" class="hover:underline">Dashboard</a> / New submission
      </p>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        Submit your solution
      </h1>
      <p class="mt-1 text-sm text-muted-foreground">The commit SHA is frozen after submission.</p>
    </header>

    <div class="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
      <ui-card>
        <h2 class="text-base font-semibold text-foreground">Repository details</h2>
        <form class="mt-4 space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <ui-input
            label="GitHub repository URL"
            type="url"
            formControlName="repoUrl"
            placeholder="https://github.com/owner/repo"
            [error]="repoError()"
            [required]="true"
            hint="Public repository URL."
          />

          <ui-input
            label="Branch"
            formControlName="branch"
            hint="Default branch is main."
            [error]="branchError()"
            [required]="true"
          />

          <div class="flex flex-col gap-1.5">
            <label for="submission-challenge" class="text-xs font-medium text-foreground">
              Challenge
            </label>
            <select
              id="submission-challenge"
              formControlName="challengeId"
              class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-colors focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
            >
              @for (challenge of challenges; track challenge.id) {
                <option [value]="challenge.id">{{ challenge.title }}</option>
              }
            </select>
            <p class="text-xs text-muted-foreground">
              Acceptance criteria from this challenge run against your submission.
            </p>
          </div>

          <ui-checkbox
            label="I understand the commit SHA is frozen after submission."
            formControlName="acknowledge"
          />

          @if (submitted()) {
            <div class="space-y-2">
              <ui-notice tone="success">Submission recorded. The commit SHA is frozen.</ui-notice>
              <a uiButton variant="secondary" routerLink="/dev/submissions/sub-1">View submission</a>
            </div>
          }

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <button
              uiButton
              variant="primary"
              type="submit"
              [disabled]="form.invalid || !acknowledged()"
            >
              Submit for verification
            </button>
            <a uiButton variant="secondary" routerLink="/dev">Cancel</a>
          </div>
        </form>
      </ui-card>

      <ui-card [padded]="false" class="overflow-hidden">
        <div class="px-5 pb-1 pt-4">
          <h2 class="text-base font-semibold text-foreground">Verification flow</h2>
        </div>
        <ol class="px-5">
          @for (step of flow; track step.title; let index = $index) {
            <li class="flex gap-3 border-b border-border-subtle py-3 last:border-b-0">
              <span class="font-mono text-xs font-semibold text-primary">0{{ index + 1 }}</span>
              <span class="min-w-0">
                <strong class="block text-sm font-semibold text-foreground">{{ step.title }}</strong>
                <span class="mt-0.5 block text-xs text-muted-foreground">{{ step.detail }}</span>
              </span>
            </li>
          }
        </ol>
      </ui-card>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubmissionFormComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly challenges = CHALLENGES;
  readonly attempted = signal(false);
  readonly submitted = signal(false);

  readonly flow = [
    { title: 'Submit', detail: 'Your repository and branch are recorded.' },
    { title: 'Automated tests', detail: 'Acceptance criteria run in a sandbox.' },
    { title: 'Jury review', detail: 'Passed submissions enter the evaluation queue.' },
  ] as const;

  readonly form = new FormGroup({
    repoUrl: new FormControl('', {
      nonNullable: true,
      validators: [validatePublicRepoUrl],
    }),
    branch: new FormControl('main', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    challengeId: new FormControl('ai-tomorrow', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    acknowledge: new FormControl(false, {
      nonNullable: true,
      validators: [Validators.requiredTrue],
    }),
  });

  readonly acknowledged = toSignal(this.form.controls.acknowledge.valueChanges, {
    initialValue: false,
  });

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.submitted.set(false));
  }

  repoError(): string | null {
    const control = this.form.controls.repoUrl;
    if (!control.touched && !control.dirty && !this.attempted()) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Repository URL is required.';
    }
    if (control.hasError('repoUrl')) {
      return 'Enter a public repository URL from GitHub, GitLab or Bitbucket.';
    }
    return null;
  }

  branchError(): string | null {
    const control = this.form.controls.branch;
    if (!control.touched && !control.dirty && !this.attempted()) {
      return null;
    }
    return control.hasError('required') ? 'Branch is required.' : null;
  }

  submit(): void {
    this.attempted.set(true);
    if (this.form.invalid || !this.acknowledged()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.set(true);
  }
}
