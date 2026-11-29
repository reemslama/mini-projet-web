import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { RouterLink } from '@angular/router';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft } from '@ng-icons/lucide';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [RouterLink, NgIcon],
  providers: [provideIcons({ lucideArrowLeft })],
  template: `
    <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="min-w-0 space-y-1">
        @if (backLink()) {
          <a
            [routerLink]="backLink()"
            class="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ng-icon name="lucideArrowLeft" class="size-3.5!" />
            {{ backLabel() }}
          </a>
        }
        <h1 class="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          {{ title() }}
        </h1>
        @if (description()) {
          <p class="max-w-2xl text-sm text-muted-foreground">{{ description() }}</p>
        }
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <ng-content select="[actions]" />
      </div>
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly backLink = input<string>();
  readonly backLabel = input('Back');
}
