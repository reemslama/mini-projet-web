import { ChangeDetectionStrategy, Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextInputId = 0;

/**
 * Labelled input with hint, error text and reactive-forms support.
 * Usage: `<ui-input label="Repository URL" [control]="form.controls.repo" [error]="errorText()" />`
 * or `<ui-input label="Branch" formControlName="branch" hint="Default branch is main." />`.
 */
@Component({
  selector: 'ui-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiInputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex w-full flex-col gap-1.5">
      <label [for]="fieldId()" class="text-xs font-medium text-foreground">
        {{ label() }}
        @if (required()) {
          <span class="text-error-text" aria-hidden="true">*</span>
        }
      </label>
      <input
        [id]="fieldId()"
        [type]="type()"
        [value]="value()"
        [attr.name]="name() || null"
        [attr.placeholder]="placeholder() || null"
        [attr.autocomplete]="autocomplete() || null"
        [attr.min]="min() ?? null"
        [attr.max]="max() ?? null"
        [attr.step]="step() ?? null"
        [attr.inputmode]="inputMode() || null"
        [disabled]="isDisabled()"
        [required]="required()"
        [attr.aria-invalid]="error() ? 'true' : null"
        [attr.aria-describedby]="describedBy()"
        (input)="handleInput($event)"
        (blur)="onTouched()"
        class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline disabled:cursor-not-allowed disabled:bg-surface-dim disabled:text-muted-foreground"
        [class.border-error]="!!error()"
      />
      @if (error()) {
        <p [id]="errorId()" class="text-xs text-error-text" role="alert">{{ error() }}</p>
      } @else if (hint()) {
        <p [id]="hintId()" class="text-xs text-muted-foreground">{{ hint() }}</p>
      }
    </div>
  `,
})
export class UiInputComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly hint = input<string>('');
  readonly error = input<string | null | undefined>(null);
  readonly type = input<'text' | 'email' | 'url' | 'number' | 'password' | 'search'>('text');
  readonly placeholder = input<string>('');
  readonly autocomplete = input<string>('');
  readonly name = input<string>('');
  readonly inputId = input<string>('');
  readonly min = input<number | string | null>(null);
  readonly max = input<number | string | null>(null);
  readonly step = input<number | string | null>(null);
  readonly inputMode = input<string>('');
  readonly required = input(false);

  protected readonly value = signal('');
  protected readonly isDisabled = signal(false);
  private readonly fallbackId = `ui-input-${++nextInputId}`;
  private onChange: (value: string) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected readonly fieldId = computed(() => this.inputId() || this.fallbackId);
  protected readonly hintId = computed(() => `${this.fieldId()}-hint`);
  protected readonly errorId = computed(() => `${this.fieldId()}-error`);
  protected readonly describedBy = computed(() => {
    if (this.error()) {
      return this.errorId();
    }
    return this.hint() ? this.hintId() : null;
  });

  writeValue(value: unknown): void {
    this.value.set(value === null || value === undefined ? '' : String(value));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  protected handleInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.value.set(value);
    this.onChange(value);
  }
}
