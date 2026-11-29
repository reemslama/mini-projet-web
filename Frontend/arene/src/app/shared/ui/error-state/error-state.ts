import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import type { ApiError } from '@/core/models/arena.models';
import { ZardAlertComponent } from '@/shared/components/alert';
import { ZardButtonComponent } from '@/shared/components/button';

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [ZardAlertComponent, ZardButtonComponent],
  template: `
    <div class="flex flex-col gap-3">
      <z-alert
        zType="destructive"
        [zTitle]="title()"
        [zDescription]="description()"
        class="border-destructive/30"
      />
      <div>
        <button z-button zType="outline" zSize="sm" type="button" (click)="retry.emit()">
          Retry
        </button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  readonly error = input<ApiError | null>(null);
  readonly message = input<string>();
  readonly title = input('Something went wrong');

  readonly retry = output<void>();

  protected readonly description = computed(() => {
    const explicit = this.message();
    if (explicit) {
      return explicit;
    }
    const error = this.error();
    if (!error) {
      return 'Please try again.';
    }
    return error.status ? `Error ${error.status}: ${error.message}` : error.message;
  });
}
