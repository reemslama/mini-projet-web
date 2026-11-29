import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import type { Challenge } from '@/api-clients/ms1-challenges';
import { ZardBadgeComponent } from '@/shared/components/badge';
import { ZardButtonComponent } from '@/shared/components/button';
import {
  ZardCardComponent,
  ZardCardContentComponent,
  ZardCardFooterComponent,
  ZardCardHeaderComponent,
  ZardCardTitleComponent,
} from '@/shared/components/card';

import { DeadlineCountdownComponent } from '../deadline-countdown/deadline-countdown';
import { StatusBadgeComponent } from '../status-badge/status-badge';

@Component({
  selector: 'app-challenge-card',
  standalone: true,
  imports: [
    ZardBadgeComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardCardContentComponent,
    ZardCardFooterComponent,
    ZardCardHeaderComponent,
    ZardCardTitleComponent,
    DeadlineCountdownComponent,
    StatusBadgeComponent,
  ],
  template: `
    <z-card zSize="sm" class="h-full transition-colors duration-200 hover:border-primary/40">
      <z-card-header>
        <div class="flex w-full items-start justify-between gap-3">
          <div class="min-w-0">
            <z-card-title [zTitle]="challenge().title" class="line-clamp-2" />
            <p
              class="arena-mono mt-1 truncate text-xs text-muted-foreground"
              [title]="challenge().enterpriseId"
            >
              {{ challenge().enterpriseId }}
            </p>
          </div>
          @let status = statusValue();
          @if (status) {
            <app-status-badge kind="challenge" [value]="status" />
          }
        </div>
      </z-card-header>

      <z-card-content class="flex flex-col gap-3">
        @let tags = challenge().tags ?? [];
        @if (tags.length) {
          <div class="flex flex-wrap gap-1.5">
            @for (tag of tags; track tag) {
              <z-badge zType="secondary" class="font-normal">{{ tag }}</z-badge>
            }
          </div>
        }
        <app-deadline-countdown [deadline]="challenge().deadline" />
      </z-card-content>

      <z-card-footer class="justify-end">
        <button z-button zType="outline" zSize="sm" type="button" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      </z-card-footer>
    </z-card>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChallengeCardComponent {
  readonly challenge = input.required<Challenge>();
  readonly actionLabel = input('View details');

  readonly action = output<void>();

  protected readonly statusValue = computed(() => this.challenge().status);
}
