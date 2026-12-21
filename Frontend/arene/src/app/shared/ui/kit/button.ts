import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type UiButtonVariant = 'primary' | 'secondary' | 'soft' | 'danger' | 'ghost' | 'link';
export type UiButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const BASE =
  'inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium no-underline transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50';

const VARIANTS: Record<UiButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed',
  secondary: 'border border-border bg-card text-primary hover:bg-soft active:bg-surface-container',
  soft: 'bg-soft text-primary-pressed hover:bg-surface-container active:bg-soft',
  danger: 'bg-error text-destructive-foreground hover:bg-error/90 active:bg-error/80',
  ghost: 'bg-transparent text-foreground hover:bg-soft active:bg-surface-container',
  link: 'h-auto bg-transparent p-0 text-primary underline-offset-4 hover:underline active:text-primary-pressed',
};

const SIZES: Record<UiButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-4 text-sm',
  lg: 'h-11 px-5 text-base',
  icon: 'size-9 p-0',
};

/**
 * Native button or anchor styled with the Neo Violet action hierarchy.
 * Usage: `<button uiButton variant="primary">Save</button>` or `<a uiButton variant="secondary" routerLink="/x">`. 
 */
@Component({
  selector: 'button[uiButton], a[uiButton]',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
  },
})
export class UiButtonComponent {
  readonly variant = input<UiButtonVariant>('primary');
  readonly size = input<UiButtonSize>('md');

  protected readonly classes = computed(() => {
    const variant = this.variant();
    const size = variant === 'link' ? '' : ` ${SIZES[this.size()]}`;
    return `${BASE}${size} ${VARIANTS[variant]}`;
  });
}
