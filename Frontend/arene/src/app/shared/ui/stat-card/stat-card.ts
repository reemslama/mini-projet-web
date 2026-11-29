import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  template: `
    <div class="arena-card flex flex-col gap-1 px-4 py-3.5">
      <span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">{{
        label()
      }}</span>
      <span class="arena-mono font-heading text-2xl font-semibold leading-tight">{{
        value()
      }}</span>
      @if (hint()) {
        <span class="text-xs text-muted-foreground">{{ hint() }}</span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input<string>();
}
