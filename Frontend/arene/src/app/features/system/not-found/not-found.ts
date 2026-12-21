import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UiButtonComponent } from '@/shared/ui/kit';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, UiButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="arena-container flex min-h-[70vh] flex-col items-center justify-center py-16 text-center"
      aria-labelledby="not-found-title"
    >
      <p class="font-mono text-5xl font-bold tracking-tight text-primary" aria-hidden="true">404</p>
      <h1 id="not-found-title" class="mt-4 text-xl font-semibold text-foreground">
        Page not found
      </h1>
      <p class="mt-2 text-sm text-muted-foreground">This page does not exist or has moved.</p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a uiButton routerLink="/">Go home</a>
        <a uiButton variant="secondary" routerLink="/challenges">Browse challenges</a>
      </div>
    </main>
  `,
})
export class NotFoundComponent {}
