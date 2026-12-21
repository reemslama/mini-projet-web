import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiNoticeTone = 'neutral' | 'warning' | 'error' | 'success' | 'info';

const TONES: Record<UiNoticeTone, string> = {
  neutral: 'border-border bg-surface-dim text-foreground',
  warning: 'border-accent/60 bg-accent/10 text-warning',
  error: 'border-error/30 bg-error/10 text-error-text',
  success: 'border-success/30 bg-success/10 text-success',
  info: 'border-info/30 bg-info/10 text-info',
};

/** Inline state notice. Use only for real state, never as an API apology. */
@Component({
  selector: 'ui-notice',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'tone() === "error" ? "alert" : "status"',
    '[class]': 'classes()',
  },
})
export class UiNoticeComponent {
  readonly tone = input<UiNoticeTone>('neutral');

  protected readonly classes = computed(
    () => `block rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${TONES[this.tone()]}`,
  );
}
