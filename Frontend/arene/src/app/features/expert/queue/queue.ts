import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { EXPERT_QUEUE } from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiEmptyStateComponent,
  UiTableComponent,
} from '@/shared/ui/kit';

type QueueFilter = 'all' | 'flagged' | 'mine';

@Component({
  selector: 'app-expert-queue',
  standalone: true,
  imports: [
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiEmptyStateComponent,
    UiTableComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5">
      <h1 class="text-2xl font-bold tracking-tight text-foreground">Evaluation queue</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        Only submissions with a passing verdict appear here.
      </p>
    </header>

    <div class="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter submissions">
      @for (option of filters; track option.id) {
        <button
          type="button"
          [attr.aria-pressed]="filter() === option.id"
          (click)="filter.set(option.id)"
          [class]="chipClass(option.id)"
        >
          {{ option.label }}
        </button>
      }
    </div>

    @if (filtered().length === 0) {
      <ui-empty-state title="Nothing to review" message="No flagged submissions." />
    } @else {
      <ui-card [padded]="false">
        <ui-table caption="Submissions available for review">
          <thead>
            <tr>
              <th scope="col">Challenge</th>
              <th scope="col">Repository</th>
              <th scope="col">Verdict</th>
              <th scope="col">Similarity</th>
              <th scope="col">Submitted</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of filtered(); track row.submissionId) {
              <tr>
                <td class="font-medium text-foreground">{{ row.challenge }}</td>
                <td class="font-mono text-xs text-foreground">{{ row.repo }}</td>
                <td>
                  <ui-badge tone="green">{{ row.verdict }}</ui-badge>
                </td>
                <td>
                  @if (row.flagged) {
                    <ui-badge tone="amber">Flagged</ui-badge>
                  } @else {
                    <span class="text-muted-foreground" aria-label="No similarity flag">—</span>
                  }
                </td>
                <td class="text-muted-foreground">{{ row.submitted }}</td>
                <td>
                  <a
                    uiButton
                    variant="link"
                    size="sm"
                    [routerLink]="['/expert/review', row.submissionId]"
                  >
                    Review
                  </a>
                </td>
              </tr>
            }
          </tbody>
        </ui-table>
      </ui-card>
    }
  `,
})
export class ExpertQueueComponent {
  readonly filters = [
    { id: 'all', label: 'All' },
    { id: 'flagged', label: 'Flagged' },
    { id: 'mine', label: 'Mine' },
  ] as const;
  readonly filter = signal<QueueFilter>('all');
  readonly filtered = computed(() => {
    const active = this.filter();
    if (active === 'flagged') {
      return EXPERT_QUEUE.filter(row => row.flagged);
    }
    if (active === 'mine') {
      return EXPERT_QUEUE.filter(row => row.submitted === 'Dec 21' || row.flagged);
    }
    return EXPERT_QUEUE;
  });

  chipClass(filter: QueueFilter): string {
    const base =
      'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline';
    return this.filter() === filter
      ? `${base} border-primary/30 bg-soft text-primary-pressed`
      : `${base} border-border bg-card text-secondary-text hover:bg-soft`;
  }
}
