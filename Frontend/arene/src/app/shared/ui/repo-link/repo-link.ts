import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCopy,
  lucideExternalLink,
  lucideGitBranch,
  lucideGitCommitHorizontal,
} from '@ng-icons/lucide';

import { ZardButtonComponent } from '@/shared/components/button';
import { ZardSonnerService } from '@/shared/components/sonner';

@Component({
  selector: 'app-repo-link',
  standalone: true,
  imports: [NgIcon, ZardButtonComponent],
  providers: [
    provideIcons({ lucideCopy, lucideExternalLink, lucideGitBranch, lucideGitCommitHorizontal }),
  ],
  template: `
    <div class="flex flex-wrap items-center gap-2 text-xs">
      <a
        [href]="repoUrl()"
        target="_blank"
        rel="noopener noreferrer"
        class="arena-mono inline-flex max-w-full items-center gap-1.5 rounded text-link transition-colors hover:underline"
        [title]="repoUrl()"
      >
        <ng-icon name="lucideExternalLink" class="size-3.5!" />
        <span class="truncate">{{ repoUrl() }}</span>
      </a>

      @if (branch()) {
        <span
          class="arena-mono arena-surface inline-flex items-center gap-1 px-2 py-0.5 text-muted-foreground"
        >
          <ng-icon name="lucideGitBranch" class="size-3!" />
          {{ branch() }}
        </span>
      }

      @if (commitSha()) {
        <span
          class="arena-mono arena-surface inline-flex items-center gap-1 px-2 py-0.5 text-muted-foreground"
          [title]="commitSha() ?? ''"
        >
          <ng-icon name="lucideGitCommitHorizontal" class="size-3!" />
          {{ commitSha()?.slice(0, 8) }}
        </span>
      }

      <button
        z-button
        zType="ghost"
        zSize="icon-sm"
        type="button"
        aria-label="Copy repository URL"
        (click)="copyUrl()"
      >
        <ng-icon name="lucideCopy" class="size-3.5!" />
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepoLinkComponent {
  readonly repoUrl = input.required<string>();
  readonly branch = input<string>();
  readonly commitSha = input<string | null | undefined>(null);

  private readonly sonner = inject(ZardSonnerService);

  protected async copyUrl(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      this.sonner.error('Clipboard is unavailable');
      return;
    }

    try {
      await navigator.clipboard.writeText(this.repoUrl());
      this.sonner.success('Repository URL copied');
    } catch {
      this.sonner.error('Could not copy repository URL');
    }
  }
}
