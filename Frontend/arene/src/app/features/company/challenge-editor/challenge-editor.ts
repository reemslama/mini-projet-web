import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { firstValueFrom } from 'rxjs';

import {
  ChallengesApi,
  type AcceptanceCriterion,
  type Challenge,
  type ChallengeCreate,
  type Prize,
} from '@/api-clients/ms1-challenges';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardSonnerService } from '@/shared/components/sonner';
import { ZardTabComponent, ZardTabGroupComponent } from '@/shared/components/tabs';
import { ZardTextareaComponent } from '@/shared/components/textarea';
import { ZardTooltipDirective } from '@/shared/components/tooltip';
import { ConfirmDialogComponent } from '@/shared/ui/confirm-dialog/confirm-dialog';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge';

type CriterionForm = FormGroup<{
  id: FormControl<string>;
  description: FormControl<string>;
  weight: FormControl<number | null>;
  testCommand: FormControl<string>;
}>;

type PrizeForm = FormGroup<{
  rank: FormControl<number | null>;
  amount: FormControl<number | null>;
  currency: FormControl<string>;
}>;

type BasicsValue = {
  title: string;
  description: string;
  enterpriseId: string;
  deadline: string;
  tags: string;
};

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
    message: error instanceof Error ? error.message : 'The challenge could not be saved.',
  };
}

function toDateTimeLocal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (part: number) => String(part).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

function toIso(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function newId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `criterion-${Date.now()}`;
}

@Component({
  selector: 'app-challenge-editor',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ZardButtonComponent,
    ZardInputComponent,
    ZardTabComponent,
    ZardTabGroupComponent,
    ZardTextareaComponent,
    ZardTooltipDirective,
    ConfirmDialogComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      [title]="isNew() ? 'New challenge' : 'Edit challenge'"
      description="Drafts are the only editable challenges. Saving is explicit."
      [backLink]="'/company'"
      backLabel="Dashboard"
    />

    @switch (state()) {
      @case ('loading') {
        <div
          role="status"
          class="arena-surface border px-4 py-8 text-center text-sm text-muted-foreground"
        >
          Loading challenge draft...
        </div>
      }
      @case ('error') {
        <app-error-state
          [error]="error()"
          title="The challenge could not be loaded"
          (retry)="load()"
        />
      }
      @case ('empty') {
        <app-empty-state
          title="No draft returned"
          message="The challenge response was empty. No fields can be prefilled."
        />
      }
      @case ('success') {
        @if (readOnly()) {
          <div
            role="note"
            class="arena-surface mb-5 flex flex-wrap items-center gap-3 border border-warning/30 bg-warning/5 px-4 py-3 text-sm"
          >
            <app-status-badge kind="challenge" [value]="status()" />
            <span>
              This challenge is {{ status() }}. Editing is available only while the status is DRAFT.
              The form is read only.
            </span>
          </div>
        }

        <div
          role="note"
          class="arena-surface mb-5 border border-info/25 bg-info/5 px-4 py-3 text-sm text-muted-foreground"
        >
          <p class="font-medium text-foreground">
            Contract gap: no autosave and no cancel endpoint
          </p>
          <p class="mt-1">
            Use Save draft to persist changes. Publishing is irreversible. Cancel is disabled
            because the frozen API has no cancellation endpoint.
          </p>
        </div>

        @let snapshot = formSnapshot();

        <form [formGroup]="form" class="flex flex-col gap-5">
          <z-tab-group class="block" zVariant="default">
            <z-tab label="Basics">
              <div class="arena-surface grid gap-5 border p-5 sm:grid-cols-2">
                <div class="flex flex-col gap-1.5">
                  <label for="challenge-title" class="text-sm font-medium">Title</label>
                  <input
                    id="challenge-title"
                    z-input
                    formControlName="title"
                    [attr.aria-invalid]="hasError(form.controls.title) ? 'true' : null"
                  />
                  @if (fieldError(form.controls.title)) {
                    <p class="text-xs text-destructive" role="alert">
                      {{ fieldError(form.controls.title) }}
                    </p>
                  }
                </div>

                <div class="flex flex-col gap-1.5">
                  <label for="challenge-enterprise" class="text-sm font-medium"
                    >Enterprise id</label
                  >
                  <input
                    id="challenge-enterprise"
                    z-input
                    formControlName="enterpriseId"
                    placeholder="00000000-0000-4000-8000-000000000000"
                    [attr.aria-invalid]="hasError(form.controls.enterpriseId) ? 'true' : null"
                  />
                  <p class="text-xs text-muted-foreground">UUID of your company profile.</p>
                  @if (fieldError(form.controls.enterpriseId)) {
                    <p class="text-xs text-destructive" role="alert">
                      {{ fieldError(form.controls.enterpriseId) }}
                    </p>
                  }
                </div>

                <div class="flex flex-col gap-1.5 sm:col-span-2">
                  <label for="challenge-description" class="text-sm font-medium">Description</label>
                  <textarea
                    id="challenge-description"
                    z-textarea
                    rows="6"
                    formControlName="description"
                    [attr.aria-invalid]="hasError(form.controls.description) ? 'true' : null"
                  ></textarea>
                  @if (fieldError(form.controls.description)) {
                    <p class="text-xs text-destructive" role="alert">
                      {{ fieldError(form.controls.description) }}
                    </p>
                  }
                </div>

                <div class="flex flex-col gap-1.5 sm:col-span-2">
                  <label for="challenge-tags" class="text-sm font-medium">Tags</label>
                  <input
                    id="challenge-tags"
                    z-input
                    formControlName="tags"
                    placeholder="frontend, algorithm, data"
                  />
                  <p class="text-xs text-muted-foreground">Separate tags with commas.</p>
                </div>
              </div>
            </z-tab>

            <z-tab label="Requirements">
              <div class="arena-surface flex flex-col gap-3 border p-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 class="font-heading text-base font-semibold">Acceptance criteria</h2>
                    <p class="text-xs text-muted-foreground">
                      Criterion ids are generated locally because the contract has no id allocation
                      endpoint.
                    </p>
                  </div>
                  @if (!readOnly()) {
                    <button
                      z-button
                      zType="outline"
                      zSize="sm"
                      type="button"
                      (click)="addCriterion()"
                    >
                      Add criterion
                    </button>
                  }
                </div>

                @if (criteriaForm.controls.length === 0) {
                  <p class="text-sm text-muted-foreground">No acceptance criteria defined yet.</p>
                }

                <div formArrayName="criteriaForm" class="flex flex-col gap-3">
                  @for (criterion of criteriaForm.controls; track $index; let index = $index) {
                    <fieldset
                      [formGroupName]="index"
                      class="grid gap-3 border border-border p-3 sm:grid-cols-3"
                    >
                      <div class="flex flex-col gap-1.5 sm:col-span-2">
                        <label [for]="'criterion-description-' + index" class="text-sm font-medium"
                          >Description</label
                        >
                        <input
                          [id]="'criterion-description-' + index"
                          z-input
                          formControlName="description"
                          [attr.aria-invalid]="
                            hasError(criterion.controls.description) ? 'true' : null
                          "
                        />
                        @if (fieldError(criterion.controls.description)) {
                          <p class="text-xs text-destructive" role="alert">
                            {{ fieldError(criterion.controls.description) }}
                          </p>
                        }
                      </div>

                      <div class="flex flex-col gap-1.5">
                        <label [for]="'criterion-weight-' + index" class="text-sm font-medium"
                          >Weight</label
                        >
                        <input
                          [id]="'criterion-weight-' + index"
                          z-input
                          type="number"
                          min="0"
                          step="0.01"
                          formControlName="weight"
                          [attr.aria-invalid]="hasError(criterion.controls.weight) ? 'true' : null"
                        />
                        @if (fieldError(criterion.controls.weight)) {
                          <p class="text-xs text-destructive" role="alert">
                            {{ fieldError(criterion.controls.weight) }}
                          </p>
                        }
                      </div>

                      <div class="flex flex-col gap-1.5 sm:col-span-2">
                        <label [for]="'criterion-command-' + index" class="text-sm font-medium">
                          Test command (optional)
                        </label>
                        <input
                          [id]="'criterion-command-' + index"
                          z-input
                          formControlName="testCommand"
                          class="arena-mono"
                        />
                      </div>

                      <div class="flex items-end justify-between gap-3">
                        <span
                          class="arena-mono truncate text-xs text-muted-foreground"
                          [title]="criterion.controls.id.value"
                        >
                          {{ criterion.controls.id.value }}
                        </span>
                        @if (!readOnly()) {
                          <button
                            z-button
                            zType="ghost"
                            zSize="sm"
                            type="button"
                            (click)="removeCriterion(index)"
                          >
                            Remove
                          </button>
                        }
                      </div>
                    </fieldset>
                  }
                </div>
              </div>
            </z-tab>

            <z-tab label="Deadline">
              <div class="arena-surface flex flex-col gap-3 border p-5">
                <label for="challenge-deadline" class="text-sm font-medium">Deadline</label>
                <input
                  id="challenge-deadline"
                  z-input
                  type="datetime-local"
                  formControlName="deadline"
                  [attr.aria-invalid]="hasError(form.controls.deadline) ? 'true' : null"
                />
                <p class="text-xs text-muted-foreground">
                  Stored as a UTC date-time string. The contract has no timezone field.
                </p>
                @if (fieldError(form.controls.deadline)) {
                  <p class="text-xs text-destructive" role="alert">
                    {{ fieldError(form.controls.deadline) }}
                  </p>
                }
              </div>
            </z-tab>

            <z-tab label="Prizes">
              <div class="arena-surface flex flex-col gap-3 border p-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 class="font-heading text-base font-semibold">Prizes</h2>
                    <p class="text-xs text-muted-foreground">
                      The contract describes prizes as the top three ranks.
                    </p>
                  </div>
                  @if (!readOnly()) {
                    <button z-button zType="outline" zSize="sm" type="button" (click)="addPrize()">
                      Add prize
                    </button>
                  }
                </div>

                @if (prizeForm.controls.length === 0) {
                  <p class="text-sm text-muted-foreground">No prizes defined yet.</p>
                }

                <div formArrayName="prizeForm" class="flex flex-col gap-3">
                  @for (prize of prizeForm.controls; track $index; let index = $index) {
                    <fieldset
                      [formGroupName]="index"
                      class="grid gap-3 border border-border p-3 sm:grid-cols-4"
                    >
                      <div class="flex flex-col gap-1.5">
                        <label [for]="'prize-rank-' + index" class="text-sm font-medium"
                          >Rank</label
                        >
                        <input
                          [id]="'prize-rank-' + index"
                          z-input
                          type="number"
                          min="1"
                          step="1"
                          formControlName="rank"
                          [attr.aria-invalid]="hasError(prize.controls.rank) ? 'true' : null"
                        />
                        @if (fieldError(prize.controls.rank)) {
                          <p class="text-xs text-destructive" role="alert">
                            {{ fieldError(prize.controls.rank) }}
                          </p>
                        }
                      </div>

                      <div class="flex flex-col gap-1.5">
                        <label [for]="'prize-amount-' + index" class="text-sm font-medium"
                          >Amount</label
                        >
                        <input
                          [id]="'prize-amount-' + index"
                          z-input
                          type="number"
                          min="0"
                          step="0.01"
                          formControlName="amount"
                          [attr.aria-invalid]="hasError(prize.controls.amount) ? 'true' : null"
                        />
                        @if (fieldError(prize.controls.amount)) {
                          <p class="text-xs text-destructive" role="alert">
                            {{ fieldError(prize.controls.amount) }}
                          </p>
                        }
                      </div>

                      <div class="flex flex-col gap-1.5">
                        <label [for]="'prize-currency-' + index" class="text-sm font-medium"
                          >Currency</label
                        >
                        <input
                          [id]="'prize-currency-' + index"
                          z-input
                          formControlName="currency"
                          placeholder="EUR"
                        />
                      </div>

                      <div class="flex items-end">
                        @if (!readOnly()) {
                          <button
                            z-button
                            zType="ghost"
                            zSize="sm"
                            type="button"
                            (click)="removePrize(index)"
                          >
                            Remove
                          </button>
                        }
                      </div>
                    </fieldset>
                  }
                </div>
              </div>
            </z-tab>

            <z-tab label="Review">
              <div class="flex flex-col gap-5">
                <section class="arena-surface border p-5" aria-labelledby="review-heading">
                  <h2 id="review-heading" class="font-heading mb-3 text-lg font-semibold">
                    Draft summary
                  </h2>
                  <dl class="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt class="text-muted-foreground">Title</dt>
                      <dd class="font-medium">{{ snapshot.title || 'Not set' }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Enterprise id</dt>
                      <dd class="arena-mono break-all">{{ snapshot.enterpriseId || 'Not set' }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Deadline</dt>
                      <dd class="arena-mono">{{ snapshot.deadline || 'Not set' }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Tags</dt>
                      <dd>{{ snapshot.tags || 'None' }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Acceptance criteria</dt>
                      <dd>{{ criteriaForm.controls.length }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Prizes</dt>
                      <dd>{{ prizeForm.controls.length }}</dd>
                    </div>
                  </dl>
                  <p class="mt-4 line-clamp-4 text-sm text-muted-foreground">
                    {{ snapshot.description }}
                  </p>
                </section>

                @if (!readOnly()) {
                  <div class="flex flex-wrap items-center gap-3">
                    <button
                      z-button
                      type="button"
                      [zLoading]="saving()"
                      [zDisabled]="publishing()"
                      (click)="saveDraft()"
                    >
                      Save draft
                    </button>
                    <button
                      z-button
                      zType="outline"
                      type="button"
                      [zDisabled]="publishing()"
                      (click)="openPublish()"
                    >
                      {{ isNew() ? 'Save and publish' : 'Publish' }}
                    </button>
                    <span
                      zTooltip="Contract gap: the frozen API has no challenge cancellation endpoint."
                      zPosition="top"
                      tabindex="0"
                      class="inline-flex"
                    >
                      <button z-button zType="ghost" type="button" zDisabled>Cancel</button>
                    </span>
                  </div>
                }
              </div>
            </z-tab>
          </z-tab-group>
        </form>

        <app-confirm-dialog
          [open]="publishOpen()"
          title="Publish this challenge?"
          message="Publishing is irreversible and makes the challenge visible to developers."
          confirmLabel="Publish"
          (confirm)="confirmPublish()"
          (cancel)="closePublish()"
        />
      }
    }
  `,
})
export class ChallengeEditorComponent {
  private readonly api = inject(ChallengesApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly sonner = inject(ZardSonnerService);

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly challenge = signal<Challenge | null>(null);
  readonly saving = signal(false);
  readonly publishing = signal(false);
  readonly publishOpen = signal(false);
  readonly submitted = signal(false);

  readonly criteriaForm = new FormArray<CriterionForm>([]);
  readonly prizeForm = new FormArray<PrizeForm>([]);

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    enterpriseId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(UUID_PATTERN)],
    }),
    deadline: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    tags: new FormControl('', { nonNullable: true }),
    criteriaForm: this.criteriaForm,
    prizeForm: this.prizeForm,
  });

  readonly id = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  readonly isNew = computed(() => this.id() === null);
  readonly status = computed(() => this.challenge()?.status ?? 'DRAFT');
  readonly readOnly = computed(() => !this.isNew() && this.status() !== 'DRAFT');

  constructor() {
    void this.load();
  }

  formSnapshot(): BasicsValue {
    const value = this.form.getRawValue();
    return {
      title: value.title,
      description: value.description,
      enterpriseId: value.enterpriseId,
      deadline: value.deadline,
      tags: value.tags,
    };
  }

  hasError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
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
      return 'The value must not be negative.';
    }
    if (control.hasError('maxlength')) {
      return 'The value is too long.';
    }
    return 'Check this value.';
  }

  async load(): Promise<void> {
    const id = this.id();
    if (!id) {
      this.challenge.set(null);
      this.criteriaForm.clear();
      this.prizeForm.clear();
      this.form.enable();
      this.state.set('success');
      return;
    }

    this.state.set('loading');
    this.error.set(null);

    try {
      const [challenge, criteria, prizes] = await Promise.all([
        firstValueFrom(this.api.get(id)),
        firstValueFrom(this.api.criteria(id)),
        firstValueFrom(this.api.prizes(id)),
      ]);

      this.challenge.set(challenge);
      this.form.reset({
        title: challenge.title,
        description: challenge.description,
        enterpriseId: challenge.enterpriseId,
        deadline: toDateTimeLocal(challenge.deadline),
        tags: (challenge.tags ?? []).join(', '),
      });
      this.criteriaForm.clear();
      for (const criterion of criteria) {
        this.criteriaForm.push(this.createCriterion(criterion));
      }
      this.prizeForm.clear();
      for (const prize of prizes) {
        this.prizeForm.push(this.createPrize(prize));
      }

      if (this.readOnly()) {
        this.form.disable();
        this.criteriaForm.disable();
        this.prizeForm.disable();
      } else {
        this.form.enable();
        this.criteriaForm.enable();
        this.prizeForm.enable();
      }

      this.state.set(challenge.id ? 'success' : 'empty');
    } catch (unknownError) {
      this.error.set(toApiError(unknownError));
      this.state.set('error');
    }
  }

  addCriterion(): void {
    if (this.readOnly()) {
      return;
    }
    this.criteriaForm.push(this.createCriterion());
  }

  removeCriterion(index: number): void {
    if (this.readOnly()) {
      return;
    }
    this.criteriaForm.removeAt(index);
  }

  addPrize(): void {
    if (this.readOnly()) {
      return;
    }
    this.prizeForm.push(this.createPrize());
  }

  removePrize(index: number): void {
    if (this.readOnly()) {
      return;
    }
    this.prizeForm.removeAt(index);
  }

  openPublish(): void {
    if (this.readOnly()) {
      return;
    }
    this.publishOpen.set(true);
  }

  closePublish(): void {
    this.publishOpen.set(false);
  }

  async saveDraft(): Promise<boolean> {
    if (this.readOnly()) {
      return false;
    }

    this.submitted.set(true);
    this.form.markAllAsTouched();
    this.criteriaForm.markAllAsTouched();
    this.prizeForm.markAllAsTouched();

    if (this.form.invalid || this.criteriaForm.invalid || this.prizeForm.invalid) {
      this.sonner.error('Complete the highlighted fields before saving.');
      return false;
    }

    this.saving.set(true);

    try {
      const body = this.buildBody();
      const criteria = this.buildCriteria();
      const prizes = this.buildPrizes();
      let id = this.id();

      if (id) {
        await firstValueFrom(this.api.update(id, body));
      } else {
        const created = await firstValueFrom(this.api.create(body));
        id = created.id ?? null;
        if (!id) {
          throw {
            status: 0,
            message: 'The create response did not include a challenge id.',
          } satisfies ApiError;
        }
        this.id.set(id);
        this.challenge.set(created);
        await this.router.navigate(['/company/challenges', id, 'edit'], { replaceUrl: true });
      }

      await firstValueFrom(this.api.setCriteria(id, criteria));
      await firstValueFrom(this.api.setPrizes(id, prizes));
      this.challenge.update((current) => (current ? { ...current, ...body } : current));
      this.sonner.success('Draft saved.');
      return true;
    } catch (unknownError) {
      const apiError = toApiError(unknownError);
      this.error.set(apiError);
      this.sonner.error(apiError.message, { description: 'The draft was not saved.' });
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async confirmPublish(): Promise<void> {
    this.closePublish();
    if (this.readOnly()) {
      return;
    }

    this.publishing.set(true);
    try {
      if (!(await this.saveDraft())) {
        return;
      }
      const id = this.id();
      if (!id) {
        return;
      }

      await firstValueFrom(this.api.publish(id));
      this.sonner.success('Challenge published.');
      await this.load();
    } catch (unknownError) {
      const apiError = toApiError(unknownError);
      this.error.set(apiError);
      this.sonner.error(apiError.message, { description: 'The challenge was not published.' });
    } finally {
      this.publishing.set(false);
    }
  }

  private createCriterion(criterion?: AcceptanceCriterion): CriterionForm {
    return new FormGroup({
      id: new FormControl(criterion?.id ?? newId(), { nonNullable: true }),
      description: new FormControl(criterion?.description ?? '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      weight: new FormControl<number | null>(criterion?.weight ?? null, [
        Validators.required,
        Validators.min(0),
      ]),
      testCommand: new FormControl(criterion?.testCommand ?? '', { nonNullable: true }),
    });
  }

  private createPrize(prize?: Prize): PrizeForm {
    return new FormGroup({
      rank: new FormControl<number | null>(prize?.rank ?? null, [
        Validators.required,
        Validators.min(1),
      ]),
      amount: new FormControl<number | null>(prize?.amount ?? null, [
        Validators.required,
        Validators.min(0),
      ]),
      currency: new FormControl(prize?.currency ?? 'EUR', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    });
  }

  private buildBody(): ChallengeCreate {
    const value = this.form.getRawValue();
    const tags = value.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    return {
      title: value.title.trim(),
      description: value.description.trim(),
      enterpriseId: value.enterpriseId.trim(),
      deadline: toIso(value.deadline),
      tags,
    };
  }

  private buildCriteria(): AcceptanceCriterion[] {
    return this.criteriaForm.getRawValue().map((criterion) => {
      const testCommand = (criterion.testCommand ?? '').trim();
      return {
        id: criterion.id,
        description: criterion.description.trim(),
        weight: Number(criterion.weight),
        ...(testCommand ? { testCommand } : {}),
      };
    });
  }

  private buildPrizes(): Prize[] {
    return this.prizeForm.getRawValue().map((prize) => ({
      rank: Number(prize.rank),
      amount: Number(prize.amount),
      currency: prize.currency.trim(),
    }));
  }
}
