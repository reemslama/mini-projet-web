import { ChangeDetectionStrategy, Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextCheckboxId = 0;

/** Native checkbox with persistent label, hint/error text and reactive-forms support. */
@Component({
  selector: 'ui-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiCheckboxComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1">
      <label [for]="fieldId()" class="flex items-start gap-2 text-sm text-foreground">
        <input
          [id]="fieldId()"
          type="checkbox"
          [checked]="checked()"
          [disabled]="isDisabled()"
          [required]="required()"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-describedby]="error() ? errorId() : null"
          (change)="handleChange($event)"
          (blur)="onTouched()"
          class="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-input accent-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline disabled:cursor-not-allowed disabled:opacity-50"
        />
        <span>{{ label() }}</span>
      </label>
      @if (error()) {
        <p [id]="errorId()" class="pl-6 text-xs text-error-text" role="alert">{{ error() }}</p>
      } @else if (hint()) {
        <p class="pl-6 text-xs text-muted-foreground">{{ hint() }}</p>
      }
    </div>
  `,
})
export class UiCheckboxComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly hint = input<string>('');
  readonly error = input<string | null | undefined>(null);
  readonly inputId = input<string>('');
  readonly required = input(false);

  protected readonly checked = signal(false);
  protected readonly isDisabled = signal(false);
  private readonly fallbackId = `ui-checkbox-${++nextCheckboxId}`;
  private onChange: (value: boolean) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected readonly fieldId = computed(() => this.inputId() || this.fallbackId);
  protected readonly errorId = computed(() => `${this.fieldId()}-error`);

  writeValue(value: unknown): void {
    this.checked.set(Boolean(value));
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  protected handleChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.checked.set(checked);
    this.onChange(checked);
  }
}
