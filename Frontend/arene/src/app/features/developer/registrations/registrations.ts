import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  REGISTRATIONS,
  type FixtureRegistration,
} from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiDialogComponent,
  UiNoticeComponent,
  UiTableComponent,
} from '@/shared/ui/kit';

@Component({
  selector: 'app-developer-registrations',
  imports: [
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiDialogComponent,
    UiNoticeComponent,
    UiTableComponent,
  ],
  template: `
    <div class="space-y-4">
      <header>
        <h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          My registrations
        </h1>
        <p class="mt-1 text-sm text-muted-foreground">
          Challenges you applied to and their current status.
        </p>
      </header>

      @if (notice()) {
        <ui-notice tone="success">{{ notice() }}</ui-notice>
      }

      <ui-card [padded]="false" class="overflow-hidden">
        <ui-table caption="My registrations">
          <thead>
            <tr>
              <th>Challenge</th>
              <th>Status</th>
              <th>Applied</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (registration of registrations(); track registration.challengeId) {
              <tr>
                <td>
                  <strong class="font-semibold text-foreground">
                    {{ registration.challenge }}
                  </strong>
                </td>
                <td>
                  <ui-badge [tone]="registration.tone">{{ registration.status }}</ui-badge>
                </td>
                <td class="text-muted-foreground">{{ registration.applied }}</td>
                <td>
                  @if (registration.status === 'PENDING') {
                    <button
                      uiButton
                      variant="link"
                      type="button"
                      (click)="openWithdraw(registration)"
                    >
                      Withdraw
                    </button>
                  } @else {
                    <a
                      uiButton
                      variant="link"
                      [routerLink]="['/challenges', registration.challengeId]"
                    >
                      View
                    </a>
                  }
                </td>
              </tr>
            }
          </tbody>
        </ui-table>
      </ui-card>
    </div>

    <ui-dialog
      [(open)]="dialogOpen"
      title="Withdraw registration?"
      [description]="withdrawDescription()"
      confirmLabel="Withdraw"
      cancelLabel="Cancel"
      tone="danger"
      (confirmed)="confirmWithdraw()"
      (cancelled)="cancelWithdraw()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistrationsComponent {
  readonly registrations = signal<FixtureRegistration[]>(
    REGISTRATIONS.map((registration) => ({ ...registration })),
  );
  readonly dialogOpen = signal(false);
  readonly pendingWithdraw = signal<FixtureRegistration | null>(null);
  readonly notice = signal<string | null>(null);

  readonly withdrawDescription = computed(() => {
    const registration = this.pendingWithdraw();
    if (!registration) {
      return '';
    }
    return `Withdraw from ${registration.challenge}? The registration will be marked WITHDRAWN.`;
  });

  openWithdraw(registration: FixtureRegistration): void {
    this.pendingWithdraw.set(registration);
    this.notice.set(null);
    this.dialogOpen.set(true);
  }

  cancelWithdraw(): void {
    this.pendingWithdraw.set(null);
  }

  confirmWithdraw(): void {
    const target = this.pendingWithdraw();
    if (!target) {
      return;
    }
    this.registrations.update((rows) =>
      rows.map((row): FixtureRegistration =>
        row.challengeId === target.challengeId
          ? { ...row, status: 'WITHDRAWN', tone: 'neutral', action: 'View' }
          : row,
      ),
    );
    this.pendingWithdraw.set(null);
    this.notice.set('Registration withdrawn.');
  }
}
