import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import type { UiNavItem } from './navigation';

/** Compact horizontal navigation shown below 1000px so no route is left without navigation. */
@Component({
  selector: 'ui-mobile-nav',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="border-b border-border bg-card" aria-label="Compact navigation">
      <div class="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2">
        @for (item of items(); track item.label) {
          <a
            [routerLink]="item.path"
            [queryParams]="item.queryParams ?? null"
            routerLinkActive="bg-soft font-semibold text-primary-pressed"
            [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
            #rla="routerLinkActive"
            [attr.aria-current]="rla.isActive ? 'page' : null"
            class="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-soft hover:text-foreground"
          >
            {{ item.label }}
          </a>
        }
      </div>
    </nav>
  `,
  host: { class: 'block min-[1000px]:hidden' },
})
export class UiMobileNavComponent {
  readonly items = input.required<readonly UiNavItem[]>();
}
