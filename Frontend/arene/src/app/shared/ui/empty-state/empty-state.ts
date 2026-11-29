import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { provideIcons } from '@ng-icons/core';
import { lucideInbox } from '@ng-icons/lucide';

import { ZardButtonComponent } from '@/shared/components/button';
import { ZardEmptyComponent } from '@/shared/components/empty';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [ZardButtonComponent, ZardEmptyComponent],
  providers: [provideIcons({ lucideInbox })],
  template: `
    <z-empty
      [zTitle]="title()"
      [zDescription]="message()"
      zIcon="lucideInbox"
      class="arena-surface border"
    >
      @if (actionLabel()) {
        <button z-button zType="outline" zSize="sm" type="button" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </z-empty>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input<string>('');
  readonly actionLabel = input<string>();

  readonly action = output<void>();
}
