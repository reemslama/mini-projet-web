import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Loading-state surface. Render alone while data is pending; no copy claims fake progress. */
@Component({
  selector: 'ui-loading-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-10 text-sm text-muted-foreground"
      role="status"
      aria-live="polite"
    >
      <span
        class="size-4 animate-spin rounded-full border-2 border-border border-t-primary"
        aria-hidden="true"
      ></span>
      <span>{{ label() }}</span>
    </div>
  `,
  host: { class: 'block' },
})
export class UiLoadingStateComponent {
  readonly label = input('Loading…');
}
