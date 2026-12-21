import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Semantic table wrapper with horizontal overflow. Project a `<thead>` and `<tbody>`.
 * Keep the row identifier, status and action in the same row so they scroll together.
 */
@Component({
  selector: 'ui-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full overflow-x-auto">
      <table class="w-full min-w-[560px] border-collapse text-left text-sm">
        @if (caption()) {
          <caption class="sr-only">{{ caption() }}</caption>
        }
        <ng-content />
      </table>
    </div>
  `,
  host: { class: 'block w-full' },
})
export class UiTableComponent {
  readonly caption = input<string>('');
}
