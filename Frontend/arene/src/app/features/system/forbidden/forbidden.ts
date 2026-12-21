import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UiButtonComponent } from '@/shared/ui/kit';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink, UiButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="arena-container flex min-h-[70vh] flex-col items-center justify-center py-16 text-center"
      aria-labelledby="forbidden-title"
    >
      <p class="font-mono text-5xl font-bold tracking-tight text-primary" aria-hidden="true">403</p>
      <h1 id="forbidden-title" class="mt-4 text-xl font-semibold text-foreground">Access denied</h1>
      <p class="mt-2 text-sm text-muted-foreground">You do not have permission for this page.</p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a uiButton routerLink="/challenges">Back to challenges</a>
        <a uiButton variant="secondary" routerLink="/">Go home</a>
      </div>
    </main>
  `,
})
export class ForbiddenComponent {}
