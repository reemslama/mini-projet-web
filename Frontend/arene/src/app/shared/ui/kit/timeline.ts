import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface UiTimelineItem {
  readonly title: string;
  readonly meta?: string;
}

/** Vertical activity timeline for submission and evaluation events. */
@Component({
  selector: 'ui-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="ml-1 border-l-2 border-border pl-4">
      @for (item of items(); track item.title + (item.meta ?? '')) {
        <li class="relative pb-4 text-xs last:pb-0">
          <span
            class="absolute top-1 -left-[21px] size-2.5 rounded-full border-2 border-card bg-primary"
            aria-hidden="true"
          ></span>
          <span class="block text-sm font-medium text-foreground">{{ item.title }}</span>
          @if (item.meta) {
            <span class="block text-xs text-muted-foreground">{{ item.meta }}</span>
          }
        </li>
      }
    </ol>
  `,
  host: { class: 'block' },
})
export class UiTimelineComponent {
  readonly items = input.required<readonly UiTimelineItem[]>();
}
