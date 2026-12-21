import { ChangeDetectionStrategy, Component, ElementRef, QueryList, ViewChildren, computed, input, model } from '@angular/core';

export interface UiTab {
  readonly id: string;
  readonly label: string;
}

/** Keyboard-operable tab strip with underline indicator and aria-selected state. */
@Component({
  selector: 'ui-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="tablist"
      [attr.aria-label]="ariaLabel()"
      class="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-border"
    >
      @for (tab of tabs(); track tab.id; let i = $index) {
        <button
          #tabButton
          type="button"
          role="tab"
          [id]="'tab-' + tab.id"
          [attr.aria-selected]="selected() === tab.id"
          [attr.aria-controls]="tab.id"
          [tabIndex]="selected() === tab.id ? 0 : -1"
          [class]="tabClass(tab.id)"
          (click)="select(tab.id)"
          (keydown)="onKeydown($event, i)"
        >
          {{ tab.label }}
        </button>
      }
    </div>
    <ng-content />
  `,
  host: { class: 'block' },
})
export class UiTabsComponent {
  readonly tabs = input.required<readonly UiTab[]>();
  readonly active = model<string>('');
  readonly ariaLabel = input<string>('Sections');

  @ViewChildren('tabButton') private readonly tabButtons?: QueryList<ElementRef<HTMLButtonElement>>;

  protected readonly selected = computed(() => this.active() || this.tabs()[0]?.id || '');

  protected tabClass(id: string): string {
    const base =
      'relative -mb-px shrink-0 cursor-pointer border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline';
    return this.selected() === id
      ? `${base} border-primary text-primary`
      : `${base} border-transparent text-muted-foreground hover:text-foreground`;
  }

  select(id: string): void {
    this.active.set(id);
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    const count = this.tabs().length;
    if (count === 0) {
      return;
    }
    let next: number | null = null;
    if (event.key === 'ArrowRight') {
      next = (index + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = count - 1;
    }
    if (next === null) {
      return;
    }
    event.preventDefault();
    const tab = this.tabs()[next];
    if (!tab) {
      return;
    }
    this.select(tab.id);
    this.tabButtons?.get(next)?.nativeElement.focus();
  }
}
