import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<UiAvatarSize, string> = {
  sm: 'size-7 text-xs',
  md: 'size-9 text-xs',
  lg: 'size-12 text-base',
  xl: 'size-14 text-lg',
};

/** Initials avatar with size variants. Decorative when a visible name is adjacent. */
@Component({
  selector: 'ui-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ displayInitials() }}`,
  host: {
    'aria-hidden': 'true',
    '[class]': 'classes()',
  },
})
export class UiAvatarComponent {
  readonly name = input<string>('');
  readonly initials = input<string>('');
  readonly size = input<UiAvatarSize>('md');

  protected readonly computedInitials = computed(() => {
    if (this.initials()) {
      return this.initials().slice(0, 2).toUpperCase();
    }
    const parts = this.name()
      .split(/\s+/)
      .map(part => part.replace(/[^A-Za-zÀ-ÿ0-9]/g, ''))
      .filter(Boolean);
    if (parts.length === 0) {
      return '?';
    }
    if (parts.length === 1) {
      return parts[0]!.slice(0, 2).toUpperCase();
    }
    return `${parts[0]!.charAt(0)}${parts[1]!.charAt(0)}`.toUpperCase();
  });

  // Alias because the template refers to `initials()` while the input shares that name.
  protected readonly displayInitials = computed(() => this.computedInitials());

  protected readonly classes = computed(
    () =>
      `inline-flex shrink-0 items-center justify-center rounded-full bg-soft font-semibold text-primary-pressed ${SIZES[this.size()]}`,
  );
}
