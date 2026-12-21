import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Compact horizontal metric strip. Project `<ui-metric>` children. */
@Component({
  selector: 'ui-metric-rail',
  template: `
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <ng-content />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class UiMetricRailComponent {}
