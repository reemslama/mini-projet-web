import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { UiButtonComponent } from './button';

/** Error-state surface with a recovery action. Render alone. */
@Component({
  selector: 'ui-error-state',
  imports: [UiButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="rounded-xl border border-error/30 bg-error/5 px-6 py-8 text-center"
      role="alert"
    >
      <h2 class="text-base font-semibold text-error-text">{{ title() }}</h2>
      @if (message()) {
        <p class="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">{{ message() }}</p>
      }
      <button uiButton variant="secondary" size="sm" type="button" class="mt-4" (click)="retry.emit()">
        {{ retryLabel() }}
      </button>
    </div>
  `,
  host: { class: 'block' },
})
export class UiErrorStateComponent {
  readonly title = input('Something went wrong');
  readonly message = input('Check your connection and try again.');
  readonly retryLabel = input('Try again');
  readonly retry = output<void>();
}
