import { ChangeDetectionStrategy, Component } from '@angular/core';

import { CHALLENGE_WINNERS, EVALUATORS } from '@/core/data/arena-fixtures';
import { UiCardComponent, UiTableComponent } from '@/shared/ui/kit';

@Component({
  selector: 'app-expert-leaderboard',
  standalone: true,
  imports: [UiCardComponent, UiTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5">
      <h1 class="text-2xl font-bold tracking-tight text-foreground">Evaluation leaderboard</h1>
      <p class="mt-1 text-sm text-muted-foreground">Top evaluators across all judged challenges.</p>
    </header>

    <ui-card [padded]="false">
      <ui-table caption="Evaluator leaderboard">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">Evaluator</th>
            <th scope="col">Evaluations</th>
            <th scope="col">Avg score</th>
            <th scope="col">Accuracy</th>
            <th scope="col">Last active</th>
          </tr>
        </thead>
        <tbody>
          @for (evaluator of evaluators; track evaluator.rank) {
            <tr>
              <td [class]="rankClass(evaluator.rank)">{{ evaluator.rank }}</td>
              <td class="font-medium text-foreground">{{ evaluator.name }}</td>
              <td class="font-mono">{{ evaluator.evaluations }}</td>
              <td class="font-mono">{{ evaluator.average }}</td>
              <td class="font-mono">{{ evaluator.accuracy }}</td>
              <td class="text-muted-foreground">{{ evaluator.lastActive }}</td>
            </tr>
          }
        </tbody>
      </ui-table>
    </ui-card>

    <div class="mt-4">
      <ui-card>
        <h2 class="text-base font-semibold text-foreground">Challenge winners</h2>
        <ul class="mt-2 divide-y divide-border-subtle">
          @for (winner of winners; track winner.challenge) {
            <li class="flex items-center justify-between gap-4 py-3">
              <div class="min-w-0">
                <p class="text-sm font-medium text-foreground">{{ winner.challenge }}</p>
                <p class="text-xs text-muted-foreground">{{ winner.winner }}</p>
              </div>
              <strong
                class="shrink-0 font-mono text-sm"
                [class.text-warning]="winner.highlight"
                [class.text-foreground]="!winner.highlight"
              >
                {{ winner.prize }}
              </strong>
            </li>
          }
        </ul>
      </ui-card>
    </div>
  `,
})
export class ExpertLeaderboardComponent {
  readonly evaluators = EVALUATORS;
  readonly winners = CHALLENGE_WINNERS;

  rankClass(rank: number): string {
    if (rank === 1) {
      return 'font-mono font-bold text-warning';
    }
    if (rank === 2) {
      return 'font-mono font-bold text-primary';
    }
    if (rank === 3) {
      return 'font-mono font-bold text-secondary-text';
    }
    return 'font-mono font-semibold text-muted-foreground';
  }
}
