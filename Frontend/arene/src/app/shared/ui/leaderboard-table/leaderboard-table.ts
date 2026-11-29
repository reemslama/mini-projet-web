import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { LeaderboardEntry } from '@/api-clients/ms4-evaluation';
import type { ViewState } from '@/core/models/arena.models';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardSkeletonComponent } from '@/shared/components/skeleton';
import {
  ZardTableBodyComponent,
  ZardTableCellComponent,
  ZardTableComponent,
  ZardTableHeadComponent,
  ZardTableHeaderComponent,
  ZardTableRowComponent,
} from '@/shared/components/table';

import { EmptyStateComponent } from '../empty-state/empty-state';
import { ErrorStateComponent } from '../error-state/error-state';

@Component({
  selector: 'app-leaderboard-table',
  standalone: true,
  imports: [
    ZardButtonComponent,
    ZardSkeletonComponent,
    ZardTableBodyComponent,
    ZardTableCellComponent,
    ZardTableComponent,
    ZardTableHeadComponent,
    ZardTableHeaderComponent,
    ZardTableRowComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <div class="arena-card overflow-hidden">
      @switch (state()) {
        @case ('loading') {
          <div class="flex flex-col gap-2 p-4" aria-label="Loading rankings">
            @for (row of [1, 2, 3, 4]; track row) {
              <z-skeleton class="h-10 w-full" />
            }
          </div>
        }
        @case ('error') {
          <div class="p-4">
            <app-error-state [error]="null" title="Could not load rankings" />
          </div>
        }
        @case ('empty') {
          <div class="p-4">
            <app-empty-state
              title="No rankings yet"
              message="Rankings appear once evaluations are submitted."
            />
          </div>
        }
        @case ('success') {
          <div class="overflow-x-auto">
            <table z-table zSize="compact">
              <thead z-table-header>
                <tr z-table-row>
                  <th z-table-head class="w-16">Rank</th>
                  <th z-table-head>Submission</th>
                  <th z-table-head class="text-right">Average score</th>
                  <th z-table-head class="text-right">Evaluations</th>
                </tr>
              </thead>
              <tbody z-table-body>
                @for (entry of entries(); track $index) {
                  <tr z-table-row>
                    <td z-table-cell [class]="rankClass(entry.rank)">{{ entry.rank ?? '' }}</td>
                    <td z-table-cell>
                      @if (entry.submissionId) {
                        <span class="arena-mono text-xs" [title]="entry.submissionId">{{
                          entry.submissionId
                        }}</span>
                      } @else {
                        <span class="text-muted-foreground">Unavailable</span>
                      }
                    </td>
                    <td z-table-cell class="arena-mono text-right">
                      {{ entry.averageScore ?? '' }}
                    </td>
                    <td z-table-cell class="arena-mono text-right">
                      {{ entry.evaluationsCount ?? '' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (showDeclare()) {
            <div class="flex justify-end border-t p-4">
              <button
                z-button
                type="button"
                [zLoading]="declarePending()"
                (click)="declareWinners.emit()"
              >
                Declare winners
              </button>
            </div>
          }
        }
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaderboardTableComponent {
  readonly entries = input<LeaderboardEntry[]>([]);
  readonly state = input<ViewState>('loading');
  readonly showDeclare = input(false);
  readonly declarePending = input(false);

  readonly declareWinners = output<void>();

  protected rankClass(rank?: number): string {
    return rank !== undefined && rank <= 3
      ? 'arena-mono font-semibold text-primary'
      : 'arena-mono font-medium';
  }
}
