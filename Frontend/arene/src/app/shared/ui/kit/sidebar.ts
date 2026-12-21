import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';

import { NAV_ICONS, type NavGroupLabel, type UiNavItem } from './navigation';

interface NavGroup {
  readonly label: NavGroupLabel;
  readonly items: readonly UiNavItem[];
}

/** Role-aware desktop sidebar. Hidden below 1000px in favour of `ui-mobile-nav`. */
@Component({
  selector: 'ui-sidebar',
  imports: [RouterLink, RouterLinkActive, NgIcon],
  viewProviders: [provideIcons(NAV_ICONS)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside
      class="hidden w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground min-[1000px]:flex"
      aria-label="Application navigation"
    >
      <div class="flex h-16 shrink-0 items-center border-b border-sidebar-border px-5">
        <a routerLink="/" class="font-heading text-lg font-bold tracking-tight text-foreground">
          arène
        </a>
      </div>
      <nav class="flex-1 overflow-y-auto px-3 py-3">
        @for (group of groups(); track group.label) {
          <div class="mb-4 last:mb-0">
            <p class="px-2 pb-1.5 text-xs font-medium text-muted-foreground">{{ group.label }}</p>
            <div class="flex flex-col gap-0.5">
              @for (item of group.items; track item.label) {
                <a
                  [routerLink]="item.path"
                  [queryParams]="item.queryParams ?? null"
                  routerLinkActive="bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                  [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
                  #rla="routerLinkActive"
                  [attr.aria-current]="rla.isActive ? 'page' : null"
                  class="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-soft"
                >
                  <ng-icon [name]="item.icon" size="16" class="shrink-0" aria-hidden="true" />
                  <span class="truncate">{{ item.label }}</span>
                </a>
              }
            </div>
          </div>
        }
      </nav>
    </aside>
  `,
  host: { class: 'contents' },
})
export class UiSidebarComponent {
  readonly items = input.required<readonly UiNavItem[]>();

  protected readonly groups = computed<readonly NavGroup[]>(() => {
    const order: NavGroupLabel[] = ['Workspace', 'Account', 'Admin'];
    return order
      .map(label => ({ label, items: this.items().filter(item => item.group === label) }))
      .filter(group => group.items.length > 0);
  });
}
