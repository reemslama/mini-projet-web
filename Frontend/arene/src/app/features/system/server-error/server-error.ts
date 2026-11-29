import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ZardButtonComponent } from '@/shared/components/button';
import { PageHeaderComponent } from '@/shared/ui';

@Component({
  selector: 'app-server-error',
  standalone: true,
  imports: [RouterLink, ZardButtonComponent, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-16">
      <app-page-header
        title="Something went wrong"
        description="The server could not complete the request. Please try again."
      />
      <a z-button routerLink="/">Back to home</a>
    </main>
  `,
})
export class ServerErrorComponent {}
