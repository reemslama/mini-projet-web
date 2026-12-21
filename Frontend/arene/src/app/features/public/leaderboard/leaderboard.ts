import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

import {
  LEADERBOARD_BUILDERS,
  LEADERBOARD_SKILLS,
  type FixtureBuilder,
} from '@/core/data/arena-fixtures';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiCardComponent,
  UiEmptyStateComponent,
  UiTableComponent,
} from '@/shared/ui/kit';

@Component({
  selector: 'app-public-leaderboard',
  standalone: true,
  imports: [UiAvatarComponent, UiBadgeComponent, UiCardComponent, UiEmptyStateComponent, UiTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container py-10">
      <h1 class="text-3xl font-semibold tracking-tight text-foreground">Global leaderboard</h1>
      <p class="mt-2 text-sm text-muted-foreground">
        Rankings across all published challenges and evaluations.
      </p>

      <div class="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by skill">
        @for (skill of skills; track skill) {
          <button
            type="button"
            [attr.aria-pressed]="activeSkill() === skill"
            [class]="chipClass(activeSkill() === skill)"
            (click)="activeSkill.set(skill)"
          >
            {{ skill }}
          </button>
        }
      </div>

      @if (filtered().length === 0) {
        <div class="mt-6">
          <ui-empty-state
            title="No builders match this skill"
            message="Choose another skill or view all builders."
            actionLabel="Show all builders"
            (action)="activeSkill.set('All skills')"
          />
        </div>
      } @else {
        <section class="mt-6" aria-labelledby="rankings-heading">
          <h2 id="rankings-heading" class="sr-only">Builder rankings</h2>
          <p class="sr-only" aria-live="polite">
            Showing {{ filtered().length }} builders for {{ activeSkill() }}.
          </p>
          <ui-card [padded]="false" class="overflow-hidden">
            <ui-table caption="Global builder rankings by average evaluation score">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Builder</th>
                  <th scope="col">Average score</th>
                  <th scope="col">Evaluations</th>
                  <th scope="col">Badges</th>
                </tr>
              </thead>
              <tbody>
                @for (builder of filtered(); track builder.name) {
                  <tr>
                    <td [class]="'font-bold ' + rankClass(builder.rank)">
                      {{ builder.rank }}
                    </td>
                    <td>
                      <span class="flex items-center gap-2.5">
                        <ui-avatar [name]="builder.name" [initials]="builder.initials" size="sm" />
                        <span class="font-medium text-foreground">{{ builder.name }}</span>
                      </span>
                    </td>
                    <td class="arena-mono">{{ builder.average }}</td>
                    <td class="arena-mono">{{ builder.evaluations }}</td>
                    <td>
                      @if (builder.badge) {
                        <ui-badge [tone]="builder.badgeTone ?? 'violet'">{{ builder.badge }}</ui-badge>
                      } @else {
                        <span class="text-muted-foreground">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </ui-table>
          </ui-card>
        </section>
      }
    </main>
  `,
})
export class PublicLeaderboardComponent {
  protected readonly skills = LEADERBOARD_SKILLS;
  protected readonly activeSkill = signal<string>('All skills');

  protected readonly filtered = computed<readonly FixtureBuilder[]>(() => {
    const skill = this.activeSkill();
    if (skill === 'All skills') {
      return LEADERBOARD_BUILDERS;
    }
    return LEADERBOARD_BUILDERS.filter((builder) => builder.skills.includes(skill));
  });

  protected chipClass(active: boolean): string {
    const base =
      'cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline';
    return active
      ? `${base} border-primary bg-soft text-primary-pressed`
      : `${base} border-border bg-card text-muted-foreground hover:bg-soft hover:text-foreground`;
  }

  protected rankClass(rank: number): string {
    if (rank === 1) {
      return 'text-warning';
    }
    if (rank === 2) {
      return 'text-primary';
    }
    if (rank === 3) {
      return 'text-secondary-text';
    }
    return 'text-foreground';
  }
}
