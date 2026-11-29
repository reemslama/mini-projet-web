import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ZardButtonComponent } from '@/shared/components/button';
import { PageHeaderComponent } from '@/shared/ui';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink, ZardButtonComponent, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-16">
      <app-page-header
        title="Access denied"
        description="You do not have permission to view this page."
      />
      <a z-button routerLink="/">Back to home</a>
    </main>
  `,
})
export class ForbiddenComponent {}
