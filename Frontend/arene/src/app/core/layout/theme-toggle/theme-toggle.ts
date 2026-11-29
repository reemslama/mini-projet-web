import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMonitor, lucideMoon, lucideSun } from '@ng-icons/lucide';

import { ZardButtonComponent } from '@/shared/components/button';
import { EDarkModes, ZardDarkMode } from '@/shared/services/dark-mode';

@Component({
  selector: 'app-theme-toggle',
  imports: [NgIcon, ZardButtonComponent],
  viewProviders: [provideIcons({ lucideMonitor, lucideMoon, lucideSun })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      z-button
      zType="ghost"
      zSize="icon"
      [attr.aria-label]="label()"
      [title]="label()"
      (click)="cycle()"
    >
      <ng-icon [name]="icon()" size="17" />
    </button>
  `,
})
export class ThemeToggleComponent {
  private readonly darkMode = inject(ZardDarkMode);

  private static readonly ORDER: EDarkModes[] = [EDarkModes.SYSTEM, EDarkModes.DARK, EDarkModes.LIGHT];

  protected readonly icon = computed(() => {
    switch (this.darkMode.currentTheme()) {
      case EDarkModes.DARK:
        return 'lucideMoon';
      case EDarkModes.LIGHT:
        return 'lucideSun';
      default:
        return 'lucideMonitor';
    }
  });

  protected readonly label = computed(() => {
    const current = this.darkMode.currentTheme();
    const next = this.nextMode(current);
    const description =
      current === EDarkModes.SYSTEM
        ? `system (${this.darkMode.themeMode()})`
        : current;
    return `Theme: ${description}. Switch to ${next}.`;
  });

  protected cycle(): void {
    this.darkMode.toggleTheme(this.nextMode(this.darkMode.currentTheme()));
  }

  private nextMode(current: EDarkModes): EDarkModes {
    const index = ThemeToggleComponent.ORDER.indexOf(current);
    return ThemeToggleComponent.ORDER[(index + 1) % ThemeToggleComponent.ORDER.length] ?? EDarkModes.SYSTEM;
  }
}
