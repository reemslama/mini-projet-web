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
  CHALLENGE_EDITOR_TAGS,
  CHALLENGES,
  findChallenge,
} from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiDialogComponent,
  UiInputComponent,
  UiNoticeComponent,
  type UiNoticeTone,
} from '@/shared/ui/kit';

type RequirementForm = FormGroup<{
  title: FormControl<string>;
  detail: FormControl<string>;
}>;

type PrizeForm = FormGroup<{
  amount: FormControl<number | null>;
}>;

type EditorStatus = 'DRAFT' | 'PUBLISHED';

interface EditorNotice {
  readonly text: string;
  readonly tone: UiNoticeTone;
}

interface EditorInitialState {
  readonly title: string;
  readonly category: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly deadline: { readonly date: string; readonly time: string };
  readonly requirements: readonly { readonly title: string; readonly detail: string }[];
  readonly prizes: readonly number[];
}

const CATEGORIES = [
  'AI & Machine Learning',
  'Sustainability',
  'Open innovation',
  'Frontend',
  'Infra',
  'Tooling',
  'Algorithms',
  'Data',
] as const;

const PRIZE_PLACES = ['1st', '2nd', '3rd'] as const;
const PRIZE_NAMES = ['Winner', 'Runner up', 'Third place'] as const;

function parseDeadline(note: string): { date: string; time: string } {
  const match = /on ([A-Z][a-z]{2} \d{1,2}, \d{4}) at (\d{2}:\d{2})/.exec(note);
  if (!match?.[1] || !match[2]) {
    return { date: '2026-01-04', time: '23:59' };
  }
  const parsed = new Date(`${match[1]} 00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { date: '2026-01-04', time: '23:59' };
  }
  const pad = (part: number) => String(part).padStart(2, '0');
  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: match[2],
  };
}

function formatDeadline(date: string, time: string): string {
  if (!date || !time) {
    return 'Choose a closing date and time.';
  }
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return 'Choose a closing date and time.';
  }
  const day = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `Submissions close on ${day} at ${time}.`;
}

function buildInitialState(id: string | null): EditorInitialState {
  if (!id) {
    const base = findChallenge('ai-tomorrow');
    return {
      title: 'Real-time fraud detection API',
      category: 'AI & Machine Learning',
      description: base.description,
      tags: ['api', 'python', 'ml'],
      deadline: { date: '2026-01-04', time: '23:59' },
      requirements: base.requirements.map(requirement => ({ ...requirement })),
      prizes: [5000, 1500, 750],
    };
  }

  const challenge = CHALLENGES.find(item => item.id === id) ?? findChallenge(id);
  return {
    title: challenge.title,
    category: challenge.category,
    description: challenge.description,
    tags: [...challenge.tags],
    deadline: parseDeadline(challenge.deadlineNote),
    requirements: challenge.requirements.map(requirement => ({ ...requirement })),
    prizes: [0, 1, 2].map(
      index => Number((challenge.prizes[index]?.amount ?? '').replace(/[^0-9]/g, '')) || 0,
    ),
  };
}

@Component({
  selector: 'app-challenge-editor',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiDialogComponent,
    UiInputComponent,
    UiNoticeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <nav aria-label="Breadcrumb" class="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <a
            routerLink="/company"
            [queryParams]="{ view: 'challenges' }"
            class="hover:text-foreground hover:underline"
          >
            My challenges
          </a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ isEdit() ? 'Edit' : 'New' }}</span>
        </nav>
        <h1 class="text-2xl font-bold tracking-tight text-foreground">
          {{ isEdit() ? 'Edit challenge' : 'Create challenge' }}
        </h1>
        <p class="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <span>Status:</span>
          <ui-badge [tone]="status() === 'PUBLISHED' ? 'green' : 'neutral'">{{ status() }}</ui-badge>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button uiButton variant="secondary" type="button" (click)="saveDraft()">Save draft</button>
        <button
          uiButton
          variant="primary"
          type="button"
          (click)="openPublish()"
          [disabled]="status() === 'PUBLISHED'"
        >
          Publish
        </button>
      </div>
    </header>

    @if (notice(); as currentNotice) {
      <div class="mb-4">
        <ui-notice [tone]="currentNotice.tone">{{ currentNotice.text }}</ui-notice>
      </div>
    }

    <nav aria-label="Challenge steps" class="mb-4">
      <ol class="flex items-center gap-1 overflow-x-auto pb-1 sm:gap-2">
        @for (s of steps; track s.id) {
          <li class="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              (click)="goTo(s.id)"
              [attr.aria-current]="step() === s.id ? 'step' : null"
              [class]="stepButtonClass(s.id)"
            >
              <span [class]="stepCircleClass(s.id)" aria-hidden="true">
                @if (s.id < step()) {
                  ✓
                } @else {
                  {{ s.id }}
                }
              </span>
              <span>{{ s.label }}</span>
              @if (s.id < step()) {
                <span class="sr-only">(completed)</span>
              }
            </button>
            @if (!$last) {
              <span class="text-muted-foreground" aria-hidden="true">/</span>
            }
          </li>
        }
      </ol>
    </nav>

    <ui-card>
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="text-base font-semibold text-foreground">{{ currentStepLabel() }}</h2>
        <span class="text-xs text-muted-foreground">Step {{ step() }} of 5</span>
      </div>

      <div [formGroup]="form">
        @switch (step()) {
          @case (1) {
            <div class="flex flex-col gap-4">
              <ui-input
                label="Title"
                inputId="challenge-title"
                formControlName="title"
                [error]="titleError()"
                [required]="true"
              />

              <div class="flex flex-col gap-1.5">
                <label for="challenge-category" class="text-xs font-medium text-foreground">
                  Category
                </label>
                <select
                  id="challenge-category"
                  formControlName="category"
                  class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-colors duration-150 focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
                >
                  @for (category of categories; track category) {
                    <option [value]="category">{{ category }}</option>
                  }
                </select>
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="challenge-description" class="text-xs font-medium text-foreground">
                  Description
                  <span class="text-error-text" aria-hidden="true">*</span>
                </label>
                <textarea
                  id="challenge-description"
                  formControlName="description"
                  rows="4"
                  class="min-h-[96px] w-full rounded-lg border border-input bg-card p-3 text-sm leading-relaxed text-foreground transition-colors duration-150 placeholder:text-muted-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
                  [class.border-error]="!!descriptionError()"
                  [attr.aria-invalid]="descriptionError() ? 'true' : null"
                  [attr.aria-describedby]="descriptionError() ? 'challenge-description-error' : null"
                ></textarea>
                @if (descriptionError()) {
                  <p id="challenge-description-error" class="text-xs text-error-text" role="alert">
                    {{ descriptionError() }}
                  </p>
                }
              </div>

              <fieldset class="flex flex-col gap-2">
                <legend class="text-xs font-medium text-foreground">Tags</legend>
                <div class="flex flex-wrap gap-2">
                  @for (tag of allTags(); track tag) {
                    <button
                      type="button"
                      [attr.aria-pressed]="isTagSelected(tag)"
                      (click)="toggleTag(tag)"
                      [class]="tagClass(tag)"
                    >
                      {{ tag }}
                    </button>
                  }
                </div>
                <div class="mt-1 flex flex-wrap items-end gap-2">
                  <div class="flex min-w-0 flex-1 flex-col gap-1.5 sm:max-w-xs">
                    <label for="custom-tag" class="text-xs font-medium text-foreground">
                      Add a custom tag
                    </label>
                    <input
                      id="custom-tag"
                      type="text"
                      [value]="customTag()"
                      (input)="onCustomTagInput($event)"
                      (keydown.enter)="addCustomTag($event)"
                      placeholder="e.g. streaming"
                      class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
                    />
                  </div>
                  <button
                    uiButton
                    variant="secondary"
                    size="sm"
                    type="button"
                    (click)="addCustomTag($event)"
                    [disabled]="customTag().trim().length === 0"
                  >
                    Add tag
                  </button>
                </div>
              </fieldset>
            </div>
          }

          @case (2) {
            <div formArrayName="requirements" class="flex flex-col gap-3">
              @for (row of requirements.controls; track row; let i = $index) {
                <div [formGroupName]="i" class="rounded-lg border border-border bg-surface-dim p-3">
                  <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] sm:items-start">
                    <ui-input
                      label="Requirement title"
                      [inputId]="'requirement-title-' + i"
                      formControlName="title"
                      [required]="true"
                    />
                    <ui-input
                      label="Detail"
                      [inputId]="'requirement-detail-' + i"
                      formControlName="detail"
                      [required]="true"
                    />
                    <div class="sm:mt-6">
                      <button
                        uiButton
                        variant="ghost"
                        size="sm"
                        type="button"
                        (click)="removeRequirement(i)"
                        [disabled]="requirements.length === 1"
                        [attr.aria-label]="'Remove requirement ' + (i + 1)"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              }
            </div>
            @if (requirementsError()) {
              <p class="mt-2 text-xs text-error-text" role="alert">{{ requirementsError() }}</p>
            }
            <div class="mt-3">
              <button uiButton variant="secondary" size="sm" type="button" (click)="addRequirement()">
                Add requirement
              </button>
            </div>
          }

          @case (3) {
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="flex flex-col gap-1.5">
                <label for="challenge-deadline-date" class="text-xs font-medium text-foreground">
                  Deadline date
                  <span class="text-error-text" aria-hidden="true">*</span>
                </label>
                <input
                  id="challenge-deadline-date"
                  type="date"
                  formControlName="deadlineDate"
                  class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
                  [class.border-error]="!!deadlineDateError()"
                  [attr.aria-invalid]="deadlineDateError() ? 'true' : null"
                  [attr.aria-describedby]="deadlineDateError() ? 'challenge-deadline-date-error' : null"
                />
                @if (deadlineDateError()) {
                  <p id="challenge-deadline-date-error" class="text-xs text-error-text" role="alert">
                    {{ deadlineDateError() }}
                  </p>
                }
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="challenge-deadline-time" class="text-xs font-medium text-foreground">
                  Deadline time
                  <span class="text-error-text" aria-hidden="true">*</span>
                </label>
                <input
                  id="challenge-deadline-time"
                  type="time"
                  formControlName="deadlineTime"
                  class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
                  [class.border-error]="!!deadlineTimeError()"
                  [attr.aria-invalid]="deadlineTimeError() ? 'true' : null"
                  [attr.aria-describedby]="deadlineTimeError() ? 'challenge-deadline-time-error' : null"
                />
                @if (deadlineTimeError()) {
                  <p id="challenge-deadline-time-error" class="text-xs text-error-text" role="alert">
                    {{ deadlineTimeError() }}
                  </p>
                }
              </div>
            </div>
            <div class="mt-4">
              <ui-notice tone="neutral">{{ deadlineSummary() }}</ui-notice>
            </div>
          }

          @case (4) {
            <div formArrayName="prizes" class="flex flex-col gap-3">
              @for (row of prizes.controls; track row; let i = $index) {
                <div
                  [formGroupName]="i"
                  class="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div class="min-w-0">
                    <label [for]="'prize-amount-' + i" class="block text-sm font-medium text-foreground">
                      {{ prizePlace(i) }} place
                    </label>
                    <span class="text-xs text-muted-foreground">{{ prizeName(i) }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-sm text-muted-foreground" aria-hidden="true">€</span>
                    <input
                      [id]="'prize-amount-' + i"
                      type="number"
                      min="0"
                      step="50"
                      inputmode="numeric"
                      formControlName="amount"
                      class="h-9 w-32 rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
                      [class.border-error]="!!prizesError()"
                      [attr.aria-invalid]="prizesError() ? 'true' : null"
                    />
                  </div>
                </div>
              }
            </div>
            @if (prizesError()) {
              <p class="mt-2 text-xs text-error-text" role="alert">{{ prizesError() }}</p>
            }
            <div
              class="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border bg-surface-dim px-3 py-2.5"
            >
              <span class="text-sm text-muted-foreground">Total committed prizes</span>
              <strong class="text-base font-semibold text-foreground">{{ prizesTotalLabel() }}</strong>
            </div>
          }

          @case (5) {
            <dl class="grid gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <dt class="text-xs font-medium text-muted-foreground">Title</dt>
                <dd class="mt-1 text-sm text-foreground">{{ summary().title || 'Not set' }}</dd>
              </div>
              <div>
                <dt class="text-xs font-medium text-muted-foreground">Category</dt>
                <dd class="mt-1 text-sm text-foreground">{{ summary().category }}</dd>
              </div>
              <div>
                <dt class="text-xs font-medium text-muted-foreground">Deadline</dt>
                <dd class="mt-1 text-sm text-foreground">{{ summary().deadline }}</dd>
              </div>
              <div class="sm:col-span-2">
                <dt class="text-xs font-medium text-muted-foreground">Description</dt>
                <dd class="mt-1 text-sm leading-relaxed text-foreground">
                  {{ summary().description || 'Not set' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs font-medium text-muted-foreground">Tags</dt>
                <dd class="mt-1.5 flex flex-wrap gap-1.5">
                  @for (tag of selectedTags(); track tag) {
                    <ui-badge tone="violet">{{ tag }}</ui-badge>
                  }
                  @if (selectedTags().length === 0) {
                    <span class="text-sm text-muted-foreground">No tags selected</span>
                  }
                </dd>
              </div>
              <div>
                <dt class="text-xs font-medium text-muted-foreground">Total committed prizes</dt>
                <dd class="mt-1 text-sm font-semibold text-foreground">{{ summary().total }}</dd>
              </div>
              <div>
                <dt class="text-xs font-medium text-muted-foreground">Requirements</dt>
                <dd class="mt-1 text-sm text-foreground">{{ summary().requirements }} listed</dd>
              </div>
            </dl>
          }
        }
      </div>

      <div class="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
        <button
          uiButton
          variant="secondary"
          type="button"
          (click)="back()"
          [disabled]="step() === 1"
        >
          Back
        </button>
        @if (step() < 5) {
          <button uiButton variant="primary" type="button" (click)="next()">Next</button>
        } @else {
          <button
            uiButton
            variant="primary"
            type="button"
            (click)="openPublish()"
            [disabled]="status() === 'PUBLISHED'"
          >
            Publish
          </button>
        }
      </div>
    </ui-card>

    <ui-dialog
      [open]="publishOpen()"
      (openChange)="publishOpen.set($event)"
      title="Publish this challenge?"
      description="Published challenges become visible to all builders and accept registrations."
      confirmLabel="Publish"
      tone="primary"
      (confirmed)="confirmPublish()"
    />
  `,
})
export class ChallengeEditorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly id = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly steps = [
    { id: 1, label: 'Basics' },
    { id: 2, label: 'Requirements' },
    { id: 3, label: 'Deadline' },
    { id: 4, label: 'Prizes' },
    { id: 5, label: 'Review' },
  ] as const;
  readonly categories = CATEGORIES;
  readonly step = signal(1);
  readonly status = signal<EditorStatus>(this.id() ? 'PUBLISHED' : 'DRAFT');
  readonly notice = signal<EditorNotice | null>(null);
  readonly publishOpen = signal(false);
  readonly customTag = signal('');

  private readonly initial = buildInitialState(this.id());
  readonly selectedTags = signal<readonly string[]>([...this.initial.tags]);
  readonly customTags = signal<readonly string[]>([]);

  readonly requirements = new FormArray<RequirementForm>(
    this.initial.requirements.map(requirement =>
      this.createRequirement(requirement.title, requirement.detail),
    ),
  );
  readonly prizes = new FormArray<PrizeForm>(
    this.initial.prizes.map(amount => this.createPrize(amount)),
  );
  readonly form = new FormGroup({
    title: new FormControl(this.initial.title, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    category: new FormControl(this.initial.category, { nonNullable: true }),
    description: new FormControl(this.initial.description, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    deadlineDate: new FormControl(this.initial.deadline.date, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    deadlineTime: new FormControl(this.initial.deadline.time, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    requirements: this.requirements,
    prizes: this.prizes,
  });

  private readonly formChanges = toSignal(this.form.valueChanges, { initialValue: null });

  private readonly basicsAttempted = signal(false);
  private readonly requirementsAttempted = signal(false);
  private readonly deadlineAttempted = signal(false);
  private readonly prizesAttempted = signal(false);

  readonly isEdit = computed(() => this.id() !== null);
  readonly currentStepLabel = computed(
    () => this.steps.find(entry => entry.id === this.step())?.label ?? 'Basics',
  );
  readonly allTags = computed(() => [...CHALLENGE_EDITOR_TAGS, ...this.customTags()]);

  readonly titleError = computed(() => {
    this.formChanges();
    return this.basicsAttempted() && this.form.controls.title.invalid
      ? 'Enter a challenge title.'
      : null;
  });

  readonly descriptionError = computed(() => {
    this.formChanges();
    return this.basicsAttempted() && this.form.controls.description.invalid
      ? 'Describe the challenge for builders.'
      : null;
  });

  readonly requirementsError = computed(() => {
    this.formChanges();
    if (!this.requirementsAttempted()) {
      return null;
    }
    if (this.requirements.length === 0) {
      return 'Add at least one requirement.';
    }
    return this.requirements.invalid ? 'Every requirement needs a title and a detail.' : null;
  });

  readonly deadlineDateError = computed(() => {
    this.formChanges();
    return this.deadlineAttempted() && this.form.controls.deadlineDate.invalid
      ? 'Choose a closing date.'
      : null;
  });

  readonly deadlineTimeError = computed(() => {
    this.formChanges();
    return this.deadlineAttempted() && this.form.controls.deadlineTime.invalid
      ? 'Choose a closing time.'
      : null;
  });

  readonly prizesTotal = computed(() => {
    this.formChanges();
    return this.prizes.controls.reduce((sum, control) => {
      const raw = Number(control.controls.amount.value);
      return sum + (Number.isFinite(raw) && raw > 0 ? raw : 0);
    }, 0);
  });

  readonly prizesTotalLabel = computed(() => `€${this.prizesTotal().toLocaleString('en-US')}`);

  readonly prizesError = computed(() => {
    this.formChanges();
    if (!this.prizesAttempted()) {
      return null;
    }
    if (this.prizes.controls.some(control => control.controls.amount.invalid)) {
      return 'Enter a prize amount of 0 or more for each place.';
    }
    if (this.prizesTotal() <= 0) {
      return 'The total committed prize must be greater than €0.';
    }
    return null;
  });

  readonly deadlineSummary = computed(() => {
    this.formChanges();
    return formatDeadline(
      this.form.controls.deadlineDate.value,
      this.form.controls.deadlineTime.value,
    );
  });

  readonly summary = computed(() => {
    this.formChanges();
    const value = this.form.getRawValue();
    return {
      title: value.title.trim(),
      category: value.category,
      description: value.description.trim(),
      deadline: formatDeadline(value.deadlineDate, value.deadlineTime),
      requirements: this.requirements.length,
      total: this.prizesTotalLabel(),
    };
  });

  private createRequirement(title = '', detail = ''): RequirementForm {
    return new FormGroup({
      title: new FormControl(title, {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/\S/)],
      }),
      detail: new FormControl(detail, {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/\S/)],
      }),
    });
  }

  private createPrize(amount: number): PrizeForm {
    return new FormGroup({
      amount: new FormControl<number | null>(amount, {
        validators: [Validators.required, Validators.min(0)],
      }),
    });
  }

  goTo(step: number): void {
    this.step.set(step);
  }

  back(): void {
    this.step.update(current => Math.max(1, current - 1));
  }

  next(): void {
    const current = this.step();
    if (!this.validateStep(current)) {
      return;
    }
    if (current < 5) {
      this.step.set(current + 1);
    }
  }

  saveDraft(): void {
    this.notice.set({ tone: 'neutral', text: 'Draft saved.' });
  }

  openPublish(): void {
    if (this.status() === 'PUBLISHED') {
      return;
    }
    for (let step = 1; step <= 4; step += 1) {
      if (!this.validateStep(step)) {
        this.step.set(step);
        this.notice.set({
          tone: 'warning',
          text: 'Complete the highlighted fields before publishing.',
        });
        return;
      }
    }
    this.notice.set(null);
    this.publishOpen.set(true);
  }

  confirmPublish(): void {
    this.status.set('PUBLISHED');
    this.notice.set({
      tone: 'success',
      text: 'Challenge published. Builders can now discover it and register.',
    });
  }

  isTagSelected(tag: string): boolean {
    return this.selectedTags().includes(tag);
  }

  toggleTag(tag: string): void {
    this.selectedTags.update(tags =>
      tags.includes(tag) ? tags.filter(current => current !== tag) : [...tags, tag],
    );
  }

  onCustomTagInput(event: Event): void {
    this.customTag.set((event.target as HTMLInputElement).value);
  }

  addCustomTag(event?: Event): void {
    event?.preventDefault();
    const tag = this.customTag().trim();
    if (!tag) {
      return;
    }
    if (!this.allTags().includes(tag)) {
      this.customTags.update(tags => [...tags, tag]);
    }
    this.selectedTags.update(tags => (tags.includes(tag) ? tags : [...tags, tag]));
    this.customTag.set('');
  }

  addRequirement(): void {
    this.requirements.push(this.createRequirement());
  }

  removeRequirement(index: number): void {
    if (this.requirements.length > 1) {
      this.requirements.removeAt(index);
    }
  }

  prizePlace(index: number): string {
    return PRIZE_PLACES[index] ?? `${index + 1}th`;
  }

  prizeName(index: number): string {
    return PRIZE_NAMES[index] ?? `Place ${index + 1}`;
  }

  stepButtonClass(step: number): string {
    const base =
      'flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline';
    if (step === this.step()) {
      return `${base} bg-soft text-primary-pressed`;
    }
    if (step < this.step()) {
      return `${base} text-foreground hover:bg-soft`;
    }
    return `${base} text-muted-foreground hover:bg-soft hover:text-foreground`;
  }

  stepCircleClass(step: number): string {
    const base =
      'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold';
    if (step <= this.step()) {
      return `${base} bg-primary text-primary-foreground`;
    }
    return `${base} border border-border bg-surface-dim text-muted-foreground`;
  }

  tagClass(tag: string): string {
    const base =
      'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline';
    return this.isTagSelected(tag)
      ? `${base} border-primary/30 bg-soft text-primary-pressed`
      : `${base} border-border bg-card text-secondary-text hover:bg-soft`;
  }

  private validateStep(step: number): boolean {
    switch (step) {
      case 1:
        this.basicsAttempted.set(true);
        return this.form.controls.title.valid && this.form.controls.description.valid;
      case 2:
        this.requirementsAttempted.set(true);
        return this.requirements.length > 0 && this.requirements.valid;
      case 3:
        this.deadlineAttempted.set(true);
        return (
          this.form.controls.deadlineDate.valid && this.form.controls.deadlineTime.valid
        );
      case 4:
        this.prizesAttempted.set(true);
        return this.prizes.valid && this.prizesTotal() > 0;
      default:
        return true;
    }
  }
}
