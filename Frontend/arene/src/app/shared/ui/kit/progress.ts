import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiProgressTone = 'violet' | 'pink' | 'green' | 'amber' | 'blue';

const TONES: Record<UiProgressTone, string> = {
  violet: 'bg-primary',
  pink: 'bg-secondary',
  green: 'bg-success',
  amber: 'bg-accent',
  blue: 'bg-info',
};

/** Slim progress bar with accessible progressbar semantics. */
@Component({
  selector: 'ui-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="h-1.5 w-full overflow-hidden rounded-full bg-soft"
      role="progressbar"
      [attr.aria-label]="label() || null"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="clamped()"
    >
      <div class="h-full rounded-full transition-[width] duration-250 ease-out" [class]="barClass()" [style.width.%]="clamped()"></div>
    </div>
  `,
  host: { class: 'block w-full' },
})
export class UiProgressComponent {
  readonly value = input.required<number>();
  readonly tone = input<UiProgressTone>('violet');
  readonly label = input<string>('');

  protected readonly clamped = computed(() => Math.min(100, Math.max(0, Math.round(this.value()))));
  protected readonly barClass = computed(() => TONES[this.tone()]);
}
