import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import type { AppRole } from '@/core/models/arena.models';

import { AuthService } from '../auth.service';

@Component({
  selector: 'app-role-gate',
  template: `
    @if (allowed()) {
      <ng-content />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleGateComponent {
  readonly roles = input<AppRole[]>([]);

  private readonly auth = inject(AuthService);
  protected readonly allowed = computed(
    () => this.roles().length === 0 || this.roles().some(role => this.auth.hasRole(role)),
  );
}
