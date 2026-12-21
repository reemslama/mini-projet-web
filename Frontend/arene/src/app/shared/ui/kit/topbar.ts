import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideLogOut } from '@ng-icons/lucide';

import { UiAvatarComponent } from './avatar';
import { UiButtonComponent } from './button';

/** Global topbar. Public state shows Login; app state shows workspace label and avatar. */
@Component({
  selector: 'ui-topbar',
  imports: [RouterLink, RouterLinkActive, NgIcon, UiAvatarComponent, UiButtonComponent],
  viewProviders: [provideIcons({ lucideChevronDown, lucideLogOut })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header
      class="sticky top-0 z-40 flex h-16 shrink-0 items-center border-b border-border bg-card/95 backdrop-blur"
    >
      @if (mode() === 'public') {
        <div class="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 md:px-6 lg:px-8">
          <a routerLink="/" class="font-heading text-lg font-bold tracking-tight text-foreground" aria-label="arène home">
            arène
          </a>
          <nav class="flex items-center gap-1 text-sm" aria-label="Public navigation">
            <a
              routerLink="/challenges"
              routerLinkActive="bg-soft text-primary-pressed font-semibold"
              class="rounded-lg px-2.5 py-1.5 font-medium text-foreground transition-colors duration-150 hover:bg-soft"
            >
              Challenges
            </a>
            <a
              routerLink="/leaderboard"
              routerLinkActive="bg-soft text-primary-pressed font-semibold"
              class="rounded-lg px-2.5 py-1.5 font-medium text-foreground transition-colors duration-150 hover:bg-soft"
            >
              Leaderboards
            </a>
            @if (authenticated()) {
              <a uiButton variant="secondary" size="sm" routerLink="/profile" class="ml-1">
                <ui-avatar [name]="displayNameText()" size="sm" />
                <span class="hidden sm:inline">Account</span>
              </a>
            } @else {
              <button uiButton variant="primary" size="sm" type="button" class="ml-1" (click)="login.emit()">
                Login
              </button>
            }
          </nav>
        </div>
      } @else {
        <div class="flex h-16 w-full items-center justify-between gap-3 px-4 md:px-6">
          <a routerLink="/" class="font-heading text-lg font-bold tracking-tight text-foreground" aria-label="arène home">
            arène
          </a>
          <details class="group relative">
            <summary
              class="flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline [&::-webkit-details-marker]:hidden"
              [attr.aria-label]="'Account menu for ' + displayNameText()"
            >
              <span class="hidden text-muted-foreground sm:inline">Workspace ·</span>
              <span class="hidden font-semibold sm:inline">{{ displayNameText() }}</span>
              <ui-avatar [name]="displayNameText()" size="md" />
              <ng-icon name="lucideChevronDown" size="14" aria-hidden="true" />
            </summary>
            <div
              class="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-border bg-card p-1.5 shadow-md"
            >
              <a
                routerLink="/profile"
                class="block rounded-lg px-2.5 py-2 text-sm text-foreground transition-colors duration-150 hover:bg-soft"
              >
                Profile
              </a>
              <button
                type="button"
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-error-text transition-colors duration-150 hover:bg-error/10"
                (click)="logout.emit()"
              >
                <ng-icon name="lucideLogOut" size="15" aria-hidden="true" />
                Log out
              </button>
            </div>
          </details>
        </div>
      }
    </header>
  `,
  host: { class: 'block' },
})
export class UiTopbarComponent {
  readonly mode = input<'public' | 'app'>('public');
  readonly authenticated = input(false);
  readonly displayName = input('');

  readonly login = output<void>();
  readonly logout = output<void>();

  protected readonly displayNameText = computed(() => this.displayName() || 'Account');
}
