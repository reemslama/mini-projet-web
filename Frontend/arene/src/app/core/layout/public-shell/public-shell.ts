import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { AuthService } from '@/core/auth';
import { UiTopbarComponent } from '@/shared/ui/kit';

@Component({
  selector: 'app-public-shell',
  imports: [RouterLink, RouterOutlet, UiTopbarComponent],
  templateUrl: './public-shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly displayName = computed(() => this.auth.user()?.displayName || 'Account');

  protected login(): void {
    void this.auth.login();
  }
}
