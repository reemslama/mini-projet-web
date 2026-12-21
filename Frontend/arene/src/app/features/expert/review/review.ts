import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  EXPERT_QUEUE,
  EXPERT_VERIFICATION,
  RECENT_SUBMISSIONS,
  REVIEW_CRITERIA,
  SUBMISSION_DETAIL,
} from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiDialogComponent,
  UiMetricComponent,
  UiMetricRailComponent,
  UiNoticeComponent,
  type UiNoticeTone,
} from '@/shared/ui/kit';

type CriterionForm = FormGroup<{
  score: FormControl<number | null>;
}>;

interface ReviewNotice {
  readonly text: string;
  readonly tone: UiNoticeTone;
}

@Component({
  selector: 'app-expert-review',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiDialogComponent,
    UiMetricComponent,
    UiMetricRailComponent,
    UiNoticeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <nav
          aria-label="Breadcrumb"
          class="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <a routerLink="/expert" class="hover:text-foreground hover:underline">Queue</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Review</span>
        </nav>
        <h1 class="text-2xl font-bold tracking-tight text-foreground">Review submission</h1>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>{{ repo() }}</span>
          <span aria-hidden="true">·</span>
          <span class="arena-mono">{{ sha() }}</span>
          <span aria-hidden="true">·</span>
          <ui-badge tone="green">PASS</ui-badge>
        </p>
      </div>
      <button
        uiButton
        variant="danger"
        type="button"
        (click)="openDeclare()"
        [disabled]="declared()"
      >
        {{ declared() ? 'Winners declared' : 'Declare winners' }}
      </button>
    </header>

    @if (notice(); as currentNotice) {
      <div class="mb-4">
        <ui-notice [tone]="currentNotice.tone">{{ currentNotice.text }}</ui-notice>
      </div>
    }

    <div class="grid items-start gap-4 lg:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-4">
        <ui-card>
          <h2 class="mb-3 text-base font-semibold text-foreground">Verification report</h2>
          <ui-metric-rail>
            <ui-metric [value]="verification.passed" label="passed" />
            <ui-metric [value]="verification.failed" label="failed" />
            <ui-metric [value]="verification.total" label="total" />
            <ui-metric [value]="coverageLabel" label="coverage" tone="primary" />
          </ui-metric-rail>
          <pre class="arena-code mt-3 overflow-x-auto" aria-label="Verification log">{{ logText }}</pre>
          @if (verification.similar) {
            <div class="mt-3">
              <ui-notice tone="warning">
                Similarity flag: for jury review. This does not reject the submission.
              </ui-notice>
            </div>
          }
        </ui-card>
      </div>

      <div class="min-w-0">
        <ui-card>
          <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="text-base font-semibold text-foreground">Evaluation</h2>
            <span class="text-xs text-muted-foreground">Preview total: {{ previewScore() }} / 10</span>
          </div>

          <form [formGroup]="form" (ngSubmit)="openSubmit()" class="flex flex-col gap-3" novalidate>
            <div formArrayName="criteria" class="flex flex-col gap-2">
              @for (criterion of criteria; track criterion.id; let i = $index) {
                <div
                  [formGroupName]="i"
                  class="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5"
                >
                  <div class="min-w-0">
                    <label
                      [for]="'criterion-' + criterion.id"
                      class="block text-sm font-medium text-foreground"
                    >
                      {{ criterion.label }}
                    </label>
                    <span class="text-xs text-muted-foreground">{{ criterion.hint }}</span>
                  </div>
                  <input
                    [id]="'criterion-' + criterion.id"
                    type="number"
                    formControlName="score"
                    min="0"
                    [max]="criterion.max"
                    step="0.5"
                    inputmode="decimal"
                    [attr.aria-label]="criterion.label + ' score, maximum ' + criterion.max"
                    [class.border-error]="!!criteriaError()"
                    class="h-9 w-20 shrink-0 rounded-lg border border-input bg-card px-2 text-center text-sm text-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline disabled:cursor-not-allowed disabled:bg-surface-dim disabled:text-muted-foreground"
                  />
                </div>
              }
            </div>
            @if (criteriaError()) {
              <p class="text-xs text-error-text" role="alert">{{ criteriaError() }}</p>
            }

            <div class="flex flex-col gap-1.5">
              <label for="evaluation-comment" class="text-xs font-medium text-foreground">
                Comment
              </label>
              <textarea
                id="evaluation-comment"
                formControlName="comment"
                rows="3"
                class="min-h-[84px] w-full rounded-lg border border-input bg-card p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline disabled:cursor-not-allowed disabled:bg-surface-dim disabled:text-muted-foreground"
                [class.border-error]="!!commentError()"
                [attr.aria-invalid]="commentError() ? 'true' : null"
                [attr.aria-describedby]="commentError() ? 'evaluation-comment-error' : null"
              ></textarea>
              @if (commentError()) {
                <p id="evaluation-comment-error" class="text-xs text-error-text" role="alert">
                  {{ commentError() }}
                </p>
              }
            </div>

            <ui-notice tone="neutral">
              Preview is calculated from criteria weights; the backend stores the final score.
            </ui-notice>

            <div class="flex flex-wrap items-center gap-2">
              <button uiButton variant="primary" type="submit" [disabled]="submitted()">
                {{ submitted() ? 'Evaluation submitted' : 'Submit evaluation' }}
              </button>
            </div>
          </form>
        </ui-card>
      </div>
    </div>

    <ui-dialog
      [open]="declareOpen()"
      (openChange)="declareOpen.set($event)"
      [title]="declareTitle()"
      description="This finalizes the ranking and releases the prizes. It cannot be undone."
      confirmLabel="Declare winners"
      tone="danger"
      (confirmed)="confirmDeclare()"
    />

    <ui-dialog
      [open]="submitOpen()"
      (openChange)="submitOpen.set($event)"
      title="Submit evaluation?"
      [description]="submitDescription()"
      confirmLabel="Submit evaluation"
      tone="primary"
      (confirmed)="confirmSubmit()"
    />
  `,
})
export class ExpertReviewComponent {
  private readonly route = inject(ActivatedRoute);

  readonly verification = EXPERT_VERIFICATION;
  readonly criteria = REVIEW_CRITERIA;
  readonly coverageLabel = `${EXPERT_VERIFICATION.coverage}%`;
  readonly logText = EXPERT_VERIFICATION.log.join('\n');

  readonly declared = signal(false);
  readonly declaredNotice = 'Winners declared: 1st Team Atlas (€5,000).';
  readonly declareOpen = signal(false);
  readonly submitted = signal(false);
  readonly submitOpen = signal(false);
  readonly notice = signal<ReviewNotice | null>(null);
  private readonly submitAttempted = signal(false);

  private readonly submissionId = signal(
    this.route.snapshot.paramMap.get('id') ?? SUBMISSION_DETAIL.id,
  );

  private readonly criteriaArray = new FormArray<CriterionForm>(
    REVIEW_CRITERIA.map(
      criterion =>
        new FormGroup({
          score: new FormControl<number | null>(criterion.initial, {
            validators: [Validators.required, Validators.min(0), Validators.max(criterion.max)],
          }),
        }),
    ),
  );

  readonly form = new FormGroup({
    criteria: this.criteriaArray,
    comment: new FormControl('Strong implementation with clear documentation.', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
  });

  private readonly formValue = toSignal(this.form.valueChanges, { initialValue: null });

  readonly row = computed(
    () =>
      EXPERT_QUEUE.find(entry => entry.submissionId === this.submissionId()) ?? EXPERT_QUEUE[0]!,
  );
  readonly repo = computed(() => this.row().repo);
  readonly challenge = computed(() => this.row().challenge);
  readonly sha = computed(
    () =>
      RECENT_SUBMISSIONS.find(entry => entry.id === this.submissionId())?.sha ??
      SUBMISSION_DETAIL.shortSha,
  );

  readonly previewScore = computed(() => {
    this.formValue();
    const total = this.criteriaArray.controls.reduce((sum, control, index) => {
      const criterion = REVIEW_CRITERIA[index];
      if (!criterion) {
        return sum;
      }
      const raw = Number(control.controls.score.value);
      if (!Number.isFinite(raw)) {
        return sum;
      }
      const clamped = Math.min(Math.max(raw, 0), criterion.max);
      return sum + clamped * criterion.weight;
    }, 0);
    return total.toFixed(1);
  });

  readonly criteriaError = computed(() => {
    this.formValue();
    return this.submitAttempted() && this.criteriaArray.invalid
      ? 'Enter a score between 0 and 10 for each criterion.'
      : null;
  });

  readonly commentError = computed(() => {
    this.formValue();
    return this.submitAttempted() && this.form.controls.comment.invalid
      ? 'Add a short comment for the jury.'
      : null;
  });

  readonly declareTitle = computed(() => `Declare winners for ${this.challenge()}?`);

  readonly submitDescription = computed(
    () => `Your weighted score of ${this.previewScore()} / 10 is sent to the jury record.`,
  );

  openDeclare(): void {
    if (this.declared()) {
      return;
    }
    this.declareOpen.set(true);
  }

  confirmDeclare(): void {
    this.declared.set(true);
    this.notice.set({ tone: 'success', text: this.declaredNotice });
  }

  openSubmit(): void {
    if (this.submitted()) {
      return;
    }
    this.submitAttempted.set(true);
    if (this.form.invalid) {
      return;
    }
    this.submitOpen.set(true);
  }

  confirmSubmit(): void {
    const score = this.previewScore();
    this.submitted.set(true);
    this.form.disable();
    this.notice.set({
      tone: 'success',
      text: `Evaluation submitted with a score of ${score} / 10.`,
    });
  }
}
