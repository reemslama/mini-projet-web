import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMenu } from '@ng-icons/lucide';

import { AuthService } from '@/core/auth';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardSheetImports } from '@/shared/components/sheet/sheet.imports';

import { ThemeToggleComponent } from '../theme-toggle/theme-toggle';

@Component({
  selector: 'app-public-shell',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    NgIcon,
    ZardButtonComponent,
    ...ZardSheetImports,
    ThemeToggleComponent,
  ],
  viewProviders: [provideIcons({ lucideMenu })],
  templateUrl: './public-shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly menuOpen = signal(false);

  protected login(): void {
    void this.auth.login();
  }
}
