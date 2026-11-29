import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBan,
  lucideCheck,
  lucideCircleCheck,
  lucideCircleX,
  lucideClock,
  lucideFilePen,
  lucideFlag,
  lucideLoaderCircle,
  lucideMegaphone,
  lucidePencil,
  lucidePlay,
  lucideScale,
  lucideSend,
  lucideTriangleAlert,
  lucideUndo2,
  lucideX,
} from '@ng-icons/lucide';

import { ZardSpinnerComponent } from '@/shared/components/spinner';
import { mergeClasses } from '@/shared/utils/merge-classes';

import { type BadgeKind, type BadgeSpec, type BadgeTone, STATUS_MAP } from './status-map';

const TONE_CLASSES: Record<BadgeTone, string> = {
  muted: 'border-border bg-muted text-muted-foreground',
  link: 'border-link/25 bg-link/10 text-link',
  info: 'border-info/25 bg-info/10 text-info',
  warning: 'border-warning/25 bg-warning/10 text-warning',
  success: 'border-success/25 bg-success/10 text-success',
  destructive: 'border-destructive/25 bg-destructive/10 text-destructive',
};

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [NgIcon, ZardSpinnerComponent],
  providers: [
    provideIcons({
      lucideBan,
      lucideCheck,
      lucideCircleCheck,
      lucideCircleX,
      lucideClock,
      lucideFilePen,
      lucideFlag,
      lucideLoaderCircle,
      lucideMegaphone,
      lucidePencil,
      lucidePlay,
      lucideScale,
      lucideSend,
      lucideTriangleAlert,
      lucideUndo2,
      lucideX,
    }),
  ],
  template: `
    @let spec = badge();
    <span [class]="classes()" [attr.title]="spec.label">
      @if (spec.pending) {
        <z-spinner class="size-3!" zAriaLabel="Status in progress" />
      } @else if (spec.icon) {
        <ng-icon [name]="spec.icon" class="size-3!" />
      }
      <span>{{ spec.label }}</span>
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
})
export class StatusBadgeComponent {
  readonly kind = input.required<BadgeKind>();
  readonly value = input.required<string>();
  readonly size = input<'sm' | 'md'>('sm');

  protected readonly badge = computed<BadgeSpec>(() => {
    const value = this.value();
    return (
      STATUS_MAP[this.kind()][value] ?? {
        label: value,
        tone: 'muted',
        icon: '',
      }
    );
  });

  protected readonly classes = computed(() =>
    mergeClasses(
      'arena-status-badge',
      TONE_CLASSES[this.badge().tone],
      this.size() === 'md' ? 'px-2.5 py-1 text-sm' : 'px-2 py-0.5 text-xs',
    ),
  );
}
