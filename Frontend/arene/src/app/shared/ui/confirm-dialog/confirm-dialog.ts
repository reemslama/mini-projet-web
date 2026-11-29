import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { ZardButtonComponent } from '@/shared/components/button';
import {
  ZardDialogComponent,
  ZardDialogDescriptionComponent,
  ZardDialogFooterComponent,
  ZardDialogHeaderComponent,
  ZardDialogTitleComponent,
} from '@/shared/components/dialog';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [
    ZardButtonComponent,
    ZardDialogComponent,
    ZardDialogDescriptionComponent,
    ZardDialogFooterComponent,
    ZardDialogHeaderComponent,
    ZardDialogTitleComponent,
  ],
  template: `
    <z-dialog [zVisible]="open()" (zVisibleChange)="cancel.emit()">
      <z-dialog-header>
        <z-dialog-title>{{ title() }}</z-dialog-title>
        <z-dialog-description>{{ message() }}</z-dialog-description>
      </z-dialog-header>
      <z-dialog-footer>
        <button z-button zType="outline" type="button" (click)="cancel.emit()">Cancel</button>
        <button
          z-button
          type="button"
          [zType]="destructive() ? 'destructive' : 'default'"
          (click)="confirm.emit()"
        >
          {{ confirmLabel() }}
        </button>
      </z-dialog-footer>
    </z-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirm');
  readonly destructive = input(false);

  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
