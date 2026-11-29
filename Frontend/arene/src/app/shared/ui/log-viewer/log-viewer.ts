import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCopy } from '@ng-icons/lucide';

import { ZardButtonComponent } from '@/shared/components/button';
import { ZardSonnerService } from '@/shared/components/sonner';

@Component({
  selector: 'app-log-viewer',
  standalone: true,
  imports: [NgIcon, ZardButtonComponent],
  providers: [provideIcons({ lucideCopy })],
  template: `
    <div class="arena-surface overflow-hidden border">
      <div class="flex items-center justify-between border-b px-3 py-2">
        <span class="text-xs font-medium text-muted-foreground">Execution logs</span>
        <button
          z-button
          zType="ghost"
          zSize="icon-sm"
          type="button"
          aria-label="Copy logs"
          (click)="copyLogs()"
        >
          <ng-icon name="lucideCopy" class="size-3.5!" />
        </button>
      </div>
      <pre
        aria-label="Execution logs"
        tabindex="0"
        class="arena-mono max-h-80 overflow-auto whitespace-pre-wrap break-words p-3 text-xs leading-relaxed"
        >{{ text() || 'No logs available.' }}</pre>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogViewerComponent {
  readonly text = input<string>('');

  private readonly sonner = inject(ZardSonnerService);

  protected async copyLogs(): Promise<void> {
    const logs = this.text();
    if (!logs) {
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      this.sonner.error('Clipboard is unavailable');
      return;
    }

    try {
      await navigator.clipboard.writeText(logs);
      this.sonner.success('Logs copied');
    } catch {
      this.sonner.error('Could not copy logs');
    }
  }
}
