import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AuthService } from '@/core/auth';
import { UiMobileNavComponent, UiSidebarComponent, UiTopbarComponent, navForRoles } from '@/shared/ui/kit';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, UiTopbarComponent, UiSidebarComponent, UiMobileNavComponent],
  templateUrl: './app-shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);

  protected readonly items = computed(() => navForRoles(this.auth.roles()));
  protected readonly displayName = computed(() => this.auth.user()?.displayName || 'Ameen M.');

  protected logout(): void {
    void this.auth.logout();
  }
}
