import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendarClock } from '@ng-icons/lucide';

@Component({
  selector: 'app-deadline-countdown',
  standalone: true,
  imports: [NgIcon],
  providers: [provideIcons({ lucideCalendarClock })],
  template: `
    <span
      class="arena-mono inline-flex items-center gap-1.5 text-xs"
      [class]="classes()"
      [attr.aria-label]="'Deadline: ' + deadline() + ', ' + label()"
    >
      <ng-icon name="lucideCalendarClock" class="size-3.5!" />
      <time [attr.datetime]="deadline()">{{ label() }}</time>
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeadlineCountdownComponent {
  readonly deadline = input.required<string>();

  private readonly now = signal(Date.now());

  protected readonly label = computed(() => {
    const timestamp = new Date(this.deadline()).getTime();
    if (!Number.isFinite(timestamp)) {
      return 'Invalid deadline';
    }

    const remaining = timestamp - this.now();
    if (remaining <= 0) {
      return 'Deadline passed';
    }

    const minutes = Math.floor(remaining / 60_000);
    if (minutes < 60) {
      return `${Math.max(1, minutes)}m left`;
    }

    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return `${hours}h ${minutes % 60}m left`;
    }

    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h left`;
  });

  private readonly urgent = computed(() => {
    const timestamp = new Date(this.deadline()).getTime();
    if (!Number.isFinite(timestamp)) {
      return false;
    }
    return timestamp - this.now() < 24 * 60 * 60 * 1000;
  });

  protected readonly classes = computed(() =>
    this.urgent() ? 'text-warning' : 'text-muted-foreground',
  );

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
