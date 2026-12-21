import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiMetricTone = 'default' | 'primary' | 'amber' | 'pink';

const TONES: Record<UiMetricTone, string> = {
  default: 'text-foreground',
  primary: 'text-primary',
  amber: 'text-warning',
  pink: 'text-secondary-text',
};

/** Compact metric cell. Use inside a metric rail, not as oversized dashboard tiles. */
@Component({
  selector: 'ui-metric',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-lg border border-border bg-card px-3 py-2.5 text-center">
      <b class="block text-xl leading-tight font-bold" [class]="toneClass()">{{ value() }}</b>
      <span class="text-xs text-muted-foreground">{{ label() }}</span>
    </div>
  `,
  host: { class: 'block' },
})
export class UiMetricComponent {
  readonly value = input.required<string | number>();
  readonly label = input.required<string>();
  readonly tone = input<UiMetricTone>('default');

  protected readonly toneClass = computed(() => TONES[this.tone()]);
}
