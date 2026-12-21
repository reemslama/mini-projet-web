import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** White content surface with border-first elevation and 12px radius. */
@Component({
  selector: 'ui-card',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block rounded-xl border border-border bg-card text-card-foreground',
    '[class.p-5]': 'padded()',
  },
})
export class UiCardComponent {
  /** Adds standard 20px padding. Set to false for tables or custom layouts. */
  readonly padded = input(true);
}
