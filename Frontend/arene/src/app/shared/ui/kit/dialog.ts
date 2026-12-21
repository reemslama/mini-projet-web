import { ChangeDetectionStrategy, Component, ElementRef, input, model, output, viewChild } from '@angular/core';

import { UiButtonComponent } from './button';

let nextDialogId = 0;

/**
 * Confirmation dialog for publish, withdraw, reject and declare-winners actions.
 * Usage: `<ui-dialog [(open)]="confirmOpen" title="Publish challenge?" (confirmed)="publish()" />`.
 */
@Component({
  selector: 'ui-dialog',
  imports: [UiButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
        (click)="cancel()"
      >
        <div
          role="alertdialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          [attr.aria-describedby]="description() ? descriptionId : null"
          class="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl"
          (click)="$event.stopPropagation()"
        >
          <h2 [id]="titleId" class="text-lg font-semibold text-foreground">{{ title() }}</h2>
          @if (description()) {
            <p [id]="descriptionId" class="mt-2 text-sm leading-relaxed text-muted-foreground">
              {{ description() }}
            </p>
          }
          <div class="mt-5 flex flex-wrap justify-end gap-2">
            <button #cancelButton type="button" uiButton variant="secondary" (click)="cancel()">
              {{ cancelLabel() }}
            </button>
            <button
              #confirmButton
              type="button"
              uiButton
              autofocus
              [variant]="tone() === 'danger' ? 'danger' : 'primary'"
              (click)="confirm()"
            >
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class UiDialogComponent {
  readonly open = model(false);
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly tone = input<'primary' | 'danger'>('primary');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly confirmButton = viewChild('confirmButton', { read: ElementRef });
  protected readonly titleId = `ui-dialog-title-${++nextDialogId}`;
  protected readonly descriptionId = `${this.titleId}-description`;

  protected onEscape(): void {
    if (this.open()) {
      this.cancel();
    }
  }

  protected cancel(): void {
    this.open.set(false);
    this.cancelled.emit();
  }

  protected confirm(): void {
    this.open.set(false);
    this.confirmed.emit();
  }

  /** Moves keyboard focus to the confirm button. Call after opening the dialog. */
  focusConfirm(): void {
    this.confirmButton()?.nativeElement.focus();
  }
}
