import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { UiButtonComponent } from './button';

/** Empty-state surface. Render alone, never layered over populated content. */
@Component({
  selector: 'ui-empty-state',
  imports: [UiButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
      <h2 class="text-base font-semibold text-foreground">{{ title() }}</h2>
      @if (message()) {
        <p class="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">{{ message() }}</p>
      }
      @if (actionLabel()) {
        <button uiButton variant="secondary" size="sm" type="button" class="mt-4" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
      <ng-content />
    </div>
  `,
  host: { class: 'block' },
})
export class UiEmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input<string>('');
  readonly actionLabel = input<string>('');
  readonly action = output<void>();
}
