import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UiButtonComponent } from '@/shared/ui/kit';

@Component({
  selector: 'app-server-error',
  standalone: true,
  imports: [RouterLink, UiButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="arena-container flex min-h-[70vh] flex-col items-center justify-center py-16 text-center"
      aria-labelledby="server-error-title"
    >
      <p class="font-mono text-5xl font-bold tracking-tight text-primary" aria-hidden="true">500</p>
      <h1 id="server-error-title" class="mt-4 text-xl font-semibold text-foreground">
        Server error
      </h1>
      <p class="mt-2 text-sm text-muted-foreground">Something went wrong. Try again.</p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button uiButton type="button" (click)="retry()">Retry</button>
        <a uiButton variant="secondary" routerLink="/">Go home</a>
      </div>
    </main>
  `,
})
export class ServerErrorComponent {
  protected retry(): void {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }
}
