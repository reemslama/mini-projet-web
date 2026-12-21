import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiTone = 'violet' | 'pink' | 'amber' | 'green' | 'blue' | 'red' | 'neutral';

const TONES: Record<UiTone, string> = {
  violet: 'border-primary/20 bg-soft text-primary-pressed',
  pink: 'border-secondary/25 bg-secondary/10 text-secondary-text',
  amber: 'border-accent/60 bg-accent/15 text-warning',
  green: 'border-success/25 bg-success/10 text-success',
  blue: 'border-info/25 bg-info/10 text-info',
  red: 'border-error/25 bg-error/10 text-error-text',
  neutral: 'border-border bg-surface-dim text-muted-foreground',
};

/** Status pill or classification badge. Always pair with text content. */
@Component({
  selector: 'ui-badge',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    '[class]': 'classes()',
  },
})
export class UiBadgeComponent {
  readonly tone = input<UiTone>('violet');

  protected readonly classes = computed(
    () =>
      `inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium leading-5 ${TONES[this.tone()]}`,
  );
}
