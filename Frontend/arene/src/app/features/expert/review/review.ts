import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSparkles } from '@ng-icons/lucide';
import { firstValueFrom } from 'rxjs';

import { SubmissionsApi, type Submission, type Verdict } from '@/api-clients/ms3-submissions';
import { EvaluationApi, type Jury, type Rubric } from '@/api-clients/ms4-evaluation';
import {
  VerificationApi,
  type SimilarityReport,
  type SubmissionSummary,
  type Verification,
} from '@/api-clients/ms5-verification';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardNativeSelectDirective } from '@/shared/components/native-select';
import { ZardSonnerService } from '@/shared/components/sonner';
import { ZardTextareaComponent } from '@/shared/components/textarea';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header';
import { RepoLinkComponent } from '@/shared/ui/repo-link/repo-link';
import { SimilarityAlertComponent } from '@/shared/ui/similarity-alert/similarity-alert';
import { VerificationPanelComponent } from '@/shared/ui/verification-panel/verification-panel';

type ScoreForm = FormGroup<{
  criterionLabel: FormControl<string>;
  score: FormControl<number | null>;
}>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null && 'status' in error && 'message' in error) {
    const candidate = error as Partial<ApiError>;
    if (typeof candidate.status === 'number' && typeof candidate.message === 'string') {
      return { status: candidate.status, message: candidate.message };
    }
  }

  return {
    status: 0,
    message: error instanceof Error ? error.message : 'The review could not be loaded.',
  };
}

function isStatus(error: unknown, status: number): boolean {
  return toApiError(error).status === status;
}

@Component({
  selector: 'app-expert-review',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgIcon,
    ZardButtonComponent,
    ZardInputComponent,
    ZardNativeSelectDirective,
    ZardTextareaComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    RepoLinkComponent,
    SimilarityAlertComponent,
    VerificationPanelComponent,
  ],
  providers: [provideIcons({ lucideSparkles })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Review submission"
      description="Score a passed submission against a rubric."
      [backLink]="backLink()"
      backLabel="Review queue"
    />

    @switch (state()) {
      @case ('loading') {
        <div
          role="status"
          class="arena-surface border px-4 py-8 text-center text-sm text-muted-foreground"
        >
          Loading submission, verdict, rubric and similarity data...
        </div>
      }
      @case ('error') {
        <app-error-state
          [error]="error()"
          title="The review could not be loaded"
          (retry)="load()"
        />
      }
      @case ('empty') {
        <app-empty-state
          title="No submission returned"
          message="The submission response was empty, so there is nothing to score."
        />
      }
      @case ('success') {
        @let current = submission();
        @if (current) {
          <div class="grid gap-6 xl:grid-cols-2">
            <section aria-labelledby="evidence-heading" class="flex min-w-0 flex-col gap-4">
              <h2 id="evidence-heading" class="font-heading text-lg font-semibold">Evidence</h2>

              <div class="arena-surface flex flex-col gap-3 border p-4">
                <h3 class="text-sm font-medium">Repository</h3>
                <app-repo-link
                  [repoUrl]="current.repoUrl"
                  [branch]="current.branch || undefined"
                  [commitSha]="current.commitSha || undefined"
                />
                <p class="arena-mono text-xs text-muted-foreground">
                  Applicant id: {{ current.applicantId }}
                </p>
              </div>

              @if (verificationId()) {
                <app-verification-panel
                  [verification]="verification()"
                  [verdict]="verdict()"
                  [state]="verificationState()"
                  [logs]="logs()"
                  [logState]="logState()"
                  (refresh)="loadVerification()"
                  (loadLogs)="loadLogs()"
                />
              } @else {
                <div
                  role="note"
                  class="arena-surface border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-muted-foreground"
                >
                  <p class="font-medium text-foreground">Contract gap: no verification id</p>
                  <p class="mt-1">
                    No verificationId query parameter was supplied. The contract has no lookup from
                    a submission to a verification, so the verification panel is not shown. The
                    verdict below is read from the submission verdict endpoint.
                  </p>
                  @if (verdict(); as result) {
                    <p class="mt-2">Verdict: {{ result.result ?? 'not recorded' }}</p>
                  }
                </div>
              }

              @if (similarity(); as report) {
                <app-similarity-alert [report]="report" />
              } @else {
                <div
                  role="note"
                  class="arena-surface border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-muted-foreground"
                >
                  Contract gap: no similarity report was returned for this submission.
                </div>
              }

              @if (summary(); as aiSummary) {
                @if (aiSummary.summary) {
                  <section
                    class="arena-surface flex flex-col gap-2 border p-4"
                    aria-labelledby="summary-heading"
                  >
                    <h3 id="summary-heading" class="flex items-center gap-2 text-sm font-medium">
                      <ng-icon name="lucideSparkles" class="size-4!" />
                      AI summary
                    </h3>
                    <p class="text-sm text-muted-foreground">{{ aiSummary.summary }}</p>
                  </section>
                }
              }
            </section>

            <form [formGroup]="form" class="arena-surface flex min-w-0 flex-col gap-5 border p-5">
              <div class="flex flex-col gap-1.5">
                <h2 class="font-heading text-lg font-semibold">Evaluation</h2>
                <p class="text-sm text-muted-foreground">
                  Contract gap: an expert id cannot be resolved from auth claims. Enter the UUID of
                  your expert profile.
                </p>
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="expert-id" class="text-sm font-medium">Expert id</label>
                <input
                  id="expert-id"
                  z-input
                  formControlName="expertId"
                  placeholder="00000000-0000-4000-8000-000000000000"
                  [attr.aria-invalid]="hasError(form.controls.expertId) ? 'true' : null"
                />
                <p class="text-xs text-muted-foreground">UUID of your expert profile.</p>
                @if (fieldError(form.controls.expertId)) {
                  <p class="text-xs text-destructive" role="alert">
                    {{ fieldError(form.controls.expertId) }}
                  </p>
                }
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="rubric-select" class="text-sm font-medium">Rubric</label>
                <select
                  id="rubric-select"
                  z-native-select
                  [value]="selectedRubricId()"
                  (change)="onRubricChange($event)"
                >
                  @for (rubric of rubrics(); track rubric.id ?? $index) {
                    <option [value]="rubric.id ?? ''">{{ rubric.name }}</option>
                  }
                </select>
                @if (rubrics().length === 0) {
                  <p class="text-xs text-destructive" role="alert">
                    No rubric was returned for this challenge. Evaluation cannot be submitted.
                  </p>
                }
              </div>

              @if (selectedRubric(); as rubric) {
                <fieldset class="flex flex-col gap-4">
                  <legend class="mb-2 text-sm font-medium">Criteria</legend>
                  <div formArrayName="scores" class="flex flex-col gap-4">
                    @for (scoreControl of scores.controls; track $index; let index = $index) {
                      <div [formGroupName]="index" class="grid gap-1.5 sm:grid-cols-[1fr_7rem]">
                        <div>
                          <label [for]="'criterion-' + index" class="text-sm">
                            {{ rubric.criteria[index].label }}
                            <span class="text-muted-foreground">
                              (weight {{ rubric.criteria[index].weight }}, max
                              {{ rubric.criteria[index].maxScore }})
                            </span>
                          </label>
                          <input
                            [id]="'criterion-' + index"
                            z-input
                            type="number"
                            min="0"
                            [max]="rubric.criteria[index].maxScore"
                            formControlName="score"
                            [attr.aria-invalid]="
                              hasError(scoreControl.controls.score) ? 'true' : null
                            "
                          />
                          @if (fieldError(scoreControl.controls.score)) {
                            <p class="text-xs text-destructive" role="alert">
                              {{ fieldError(scoreControl.controls.score) }}
                            </p>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </fieldset>

                <div class="arena-surface flex items-center justify-between gap-3 border px-4 py-3">
                  <div>
                    <p class="text-xs text-muted-foreground">Entered score total</p>
                    <p class="text-xs text-muted-foreground">
                      Preview only; final score is calculated by the backend.
                    </p>
                  </div>
                  <output class="arena-mono text-xl font-semibold">{{ previewTotal() }}</output>
                </div>
              }

              <div class="flex flex-col gap-1.5">
                <label for="review-comment" class="text-sm font-medium">Comment</label>
                <textarea
                  id="review-comment"
                  z-textarea
                  rows="4"
                  formControlName="comment"
                ></textarea>
              </div>

              <section aria-label="Jury" class="flex flex-col gap-1.5">
                <h3 class="text-sm font-medium">Assigned jury</h3>
                @let expertIds = jury()?.expertIds ?? [];
                @if (expertIds.length) {
                  <ul class="flex flex-wrap gap-1.5">
                    @for (expertId of expertIds; track expertId) {
                      <li class="arena-mono arena-surface border px-2 py-0.5 text-xs">
                        {{ expertId }}
                      </li>
                    }
                  </ul>
                } @else {
                  <p class="text-xs text-muted-foreground">
                    No jury was returned for this challenge.
                  </p>
                }
              </section>

              @if (conflictMessage()) {
                <div
                  class="border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                  role="alert"
                >
                  {{ conflictMessage() }}
                </div>
              }

              @if (verdict()?.result !== 'PASS') {
                <div
                  class="border border-warning/30 bg-warning/5 px-3 py-2 text-sm text-muted-foreground"
                  role="note"
                >
                  Evaluation requires a PASS verdict. The current verdict is
                  {{ verdict()?.result ?? 'unavailable' }}.
                </div>
              }

              <button
                z-button
                type="button"
                [zLoading]="submitting()"
                [zDisabled]="
                  submitting() || evaluated() || verdict()?.result !== 'PASS' || !selectedRubric()
                "
                (click)="submitEvaluation()"
              >
                {{ evaluated() ? 'Evaluation submitted' : 'Submit evaluation' }}
              </button>
            </form>
          </div>
        }
      }
    }
  `,
})
export class ExpertReviewComponent {
  private readonly submissionsApi = inject(SubmissionsApi);
  private readonly evaluationApi = inject(EvaluationApi);
  private readonly verificationApi = inject(VerificationApi);
  private readonly route = inject(ActivatedRoute);
  private readonly sonner = inject(ZardSonnerService);

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly submission = signal<Submission | null>(null);
  readonly verdict = signal<Verdict | null>(null);
  readonly rubrics = signal<Rubric[]>([]);
  readonly jury = signal<Jury | null>(null);
  readonly similarity = signal<SimilarityReport | null>(null);
  readonly summary = signal<SubmissionSummary | null>(null);
  readonly verification = signal<Verification | null>(null);
  readonly verificationState = signal<ViewState>('empty');
  readonly logs = signal<string | null>(null);
  readonly logState = signal<ViewState>('empty');
  readonly conflictMessage = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly evaluated = signal(false);
  readonly selectedRubricId = signal('');

  readonly id = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  readonly challengeId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('challengeId'),
  );
  readonly verificationId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('verificationId'),
  );

  readonly backLink = computed(() => {
    const challengeId = this.challengeId();
    return challengeId ? `/expert?challengeId=${encodeURIComponent(challengeId)}` : '/expert';
  });

  readonly selectedRubric = computed(() => {
    const rubrics = this.rubrics();
    const id = this.selectedRubricId();
    return rubrics.find((rubric) => rubric.id === id) ?? rubrics[0] ?? null;
  });

  readonly scores = new FormArray<ScoreForm>([]);

  readonly form = new FormGroup({
    expertId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(UUID_PATTERN)],
    }),
    comment: new FormControl('', { nonNullable: true }),
    scores: this.scores,
  });

  constructor() {
    void this.load();
  }

  hasError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  fieldError(control: AbstractControl): string {
    if (!this.hasError(control)) {
      return '';
    }
    if (control.hasError('required')) {
      return 'This field is required.';
    }
    if (control.hasError('pattern')) {
      return 'Enter a valid UUID.';
    }
    if (control.hasError('min')) {
      return 'The score must not be negative.';
    }
    if (control.hasError('max')) {
      return 'The score exceeds the rubric maximum.';
    }
    return 'Check this value.';
  }

  previewTotal(): number {
    return this.scores.getRawValue().reduce((total, entry) => total + Number(entry.score ?? 0), 0);
  }

  onRubricChange(event: Event): void {
    const id = (event.target as HTMLSelectElement | null)?.value ?? '';
    this.selectedRubricId.set(id);
    this.rebuildScores(this.rubrics().find((rubric) => rubric.id === id) ?? null);
  }

  async load(): Promise<void> {
    const id = this.id();
    const challengeId = this.challengeId();
    if (!id || !challengeId) {
      this.error.set({
        status: 0,
        message: 'Missing id or challengeId. Open this page from the expert review queue.',
      });
      this.state.set('error');
      return;
    }

    this.state.set('loading');
    this.error.set(null);
    this.conflictMessage.set(null);
    this.evaluated.set(false);

    try {
      const [submission, verdict, rubrics, jury, similarity, verification] = await Promise.all([
        firstValueFrom(this.submissionsApi.get(id)),
        this.optionalVerdict(id),
        firstValueFrom(this.evaluationApi.listRubrics(challengeId)),
        firstValueFrom(this.evaluationApi.getJury(challengeId)),
        this.optionalSimilarity(id),
        this.optionalVerification(),
      ]);

      this.submission.set(submission);
      this.verdict.set(verdict);
      this.rubrics.set(rubrics);
      this.selectedRubricId.set(rubrics[0]?.id ?? '');
      this.rebuildScores(rubrics[0] ?? null);
      this.jury.set(jury);
      this.similarity.set(similarity);
      this.verification.set(verification);
      this.verificationState.set(verification ? 'success' : 'empty');
      this.logState.set('empty');
      this.logs.set(null);
      this.summary.set(null);
      this.state.set(submission.id ? 'success' : 'empty');

      void this.loadSummary(id);
    } catch (unknownError) {
      this.error.set(toApiError(unknownError));
      this.submission.set(null);
      this.state.set('error');
    }
  }

  async loadVerification(): Promise<void> {
    const verificationId = this.verificationId();
    if (!verificationId) {
      return;
    }

    this.verificationState.set('loading');
    try {
      const verification = await firstValueFrom(this.verificationApi.get(verificationId));
      this.verification.set(verification);
      this.verificationState.set('success');
    } catch (unknownError) {
      this.verification.set(null);
      this.verificationState.set('error');
      this.error.set(toApiError(unknownError));
    }
  }

  async loadLogs(): Promise<void> {
    const verificationId = this.verificationId();
    if (!verificationId) {
      return;
    }

    this.logState.set('loading');
    try {
      const logs = await firstValueFrom(this.verificationApi.logs(verificationId));
      this.logs.set(logs);
      this.logState.set(logs ? 'success' : 'empty');
    } catch {
      this.logs.set(null);
      this.logState.set('error');
    }
  }

  async submitEvaluation(): Promise<void> {
    const id = this.id();
    const rubric = this.selectedRubric();
    if (!id || !rubric?.id || this.verdict()?.result !== 'PASS') {
      this.conflictMessage.set('Evaluation requires a PASS verdict and a rubric with an id.');
      return;
    }

    this.form.markAllAsTouched();
    this.scores.markAllAsTouched();
    if (this.form.invalid || this.scores.invalid) {
      this.sonner.error('Complete the highlighted fields before submitting.');
      return;
    }

    this.conflictMessage.set(null);
    this.submitting.set(true);

    try {
      const value = this.form.getRawValue();
      const comment = value.comment.trim();
      await firstValueFrom(
        this.evaluationApi.createEvaluation({
          submissionId: id,
          expertId: value.expertId.trim(),
          rubricId: rubric.id ?? '',
          scores: this.scores.getRawValue().map((entry) => ({
            criterionLabel: entry.criterionLabel,
            score: Number(entry.score),
          })),
          ...(comment ? { comment } : {}),
        }),
      );
      this.evaluated.set(true);
      this.sonner.success('Evaluation submitted.');
    } catch (unknownError) {
      if (isStatus(unknownError, 409)) {
        const apiError = toApiError(unknownError);
        this.conflictMessage.set(
          apiError.message || 'This submission cannot be evaluated. Its verdict must be PASS.',
        );
        return;
      }

      const apiError = toApiError(unknownError);
      this.sonner.error(apiError.message, { description: 'The evaluation was not submitted.' });
    } finally {
      this.submitting.set(false);
    }
  }

  private rebuildScores(rubric: Rubric | null): void {
    this.scores.clear();
    for (const criterion of rubric?.criteria ?? []) {
      this.scores.push(
        new FormGroup({
          criterionLabel: new FormControl(criterion.label, { nonNullable: true }),
          score: new FormControl<number | null>(null, [
            Validators.required,
            Validators.min(0),
            Validators.max(criterion.maxScore),
          ]),
        }),
      );
    }
  }

  private async optionalVerdict(id: string): Promise<Verdict | null> {
    try {
      return await firstValueFrom(this.submissionsApi.getVerdict(id));
    } catch (error) {
      if (isStatus(error, 404)) {
        return null;
      }
      throw error;
    }
  }

  private async optionalSimilarity(id: string): Promise<SimilarityReport | null> {
    try {
      return await firstValueFrom(this.verificationApi.getSimilarity(id));
    } catch (error) {
      if (isStatus(error, 404)) {
        return null;
      }
      throw error;
    }
  }

  private async optionalVerification(): Promise<Verification | null> {
    const verificationId = this.verificationId();
    if (!verificationId) {
      return null;
    }

    try {
      return await firstValueFrom(this.verificationApi.get(verificationId));
    } catch (error) {
      if (isStatus(error, 404)) {
        return null;
      }
      throw error;
    }
  }

  private async loadSummary(id: string): Promise<void> {
    try {
      this.summary.set(await firstValueFrom(this.verificationApi.summarize(id)));
    } catch {
      this.summary.set(null);
    }
  }
}
