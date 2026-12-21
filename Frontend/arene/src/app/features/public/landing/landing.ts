import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CHALLENGES, findChallenge, type FixtureChallenge } from '@/core/data/arena-fixtures';
import { UiBadgeComponent, UiButtonComponent, UiCardComponent, UiProgressComponent } from '@/shared/ui/kit';

interface FlowStep {
  readonly number: string;
  readonly title: string;
  readonly description: string;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, UiBadgeComponent, UiButtonComponent, UiCardComponent, UiProgressComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container pb-20 pt-10 lg:pt-16">
      <section
        class="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16"
        aria-labelledby="landing-heading"
      >
        <div class="max-w-xl">
          <ui-badge tone="violet">Hackathons &amp; bounties</ui-badge>
          <h1
            id="landing-heading"
            class="mt-5 font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
          >
            Build something that matters.
          </h1>
          <p class="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            Join builders, solve real challenges, and win prizes with teams that share your
            ambition.
          </p>
          <div class="mt-8 flex flex-wrap items-center gap-3">
            <a uiButton variant="primary" size="lg" routerLink="/challenges">Browse challenges</a>
            <a uiButton variant="secondary" size="lg" routerLink="/leaderboard">View leaderboard</a>
          </div>
        </div>

        <ui-card class="shadow-sm">
          <div class="flex items-start justify-between gap-4">
            <ui-badge tone="amber">Next deadline</ui-badge>
            <span class="font-mono text-2xl font-bold tracking-tight text-foreground">
              {{ featured.prize }}
            </span>
          </div>
          <h2 class="mt-4 text-xl font-semibold text-foreground">{{ featured.title }}</h2>
          <p class="mt-1 text-sm text-muted-foreground">
            {{ featured.category }} · {{ featured.teams }} teams · Closes {{ featured.closes }}
          </p>
          <div class="mt-4">
            <ui-progress
              [value]="featured.progress"
              tone="violet"
              [label]="featured.title + ' submission progress'"
            />
          </div>
          <p class="mt-2 text-xs text-muted-foreground">
            Submissions close in {{ featured.daysLeft }} days.
          </p>
        </ui-card>
      </section>

      <section class="mt-16 border-t border-border pt-10" aria-labelledby="open-challenges-heading">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 id="open-challenges-heading" class="text-2xl font-semibold text-foreground">
            Open challenges
          </h2>
          <a uiButton variant="link" routerLink="/challenges">See all</a>
        </div>

        <ul class="mt-4 divide-y divide-border border-y border-border">
          @for (challenge of openChallenges; track challenge.id) {
            <li
              class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-4 sm:grid-cols-[72px_minmax(0,1fr)_auto_auto_auto] sm:gap-x-6"
            >
              <span class="font-mono text-xs text-muted-foreground sm:text-sm">
                {{ challenge.closes }}
              </span>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-foreground">{{ challenge.title }}</p>
                <p class="text-xs text-muted-foreground">{{ challenge.category }}</p>
              </div>
              <span class="font-mono text-sm font-semibold text-foreground">
                {{ challenge.prize }}
              </span>
              <span class="hidden text-xs text-muted-foreground sm:inline">
                {{ challenge.teams }} teams
              </span>
              <a
                uiButton
                variant="link"
                class="justify-self-end text-sm"
                [routerLink]="['/challenges', challenge.id]"
              >
                View
              </a>
            </li>
          }
        </ul>
      </section>

      <section class="mt-16" aria-labelledby="flow-heading">
        <h2 id="flow-heading" class="text-2xl font-semibold text-foreground">
          From brief to result
        </h2>
        <ol class="mt-6 grid gap-8 md:grid-cols-3 md:gap-0">
          @for (step of steps; track step.number) {
            <li class="md:px-6 md:first:pl-0 md:last:pr-0 md:[&:not(:first-child)]:border-l md:[&:not(:first-child)]:border-border">
              <span
                class="block font-mono text-4xl font-bold leading-none text-primary/20"
                aria-hidden="true"
              >
                {{ step.number }}
              </span>
              <h3 class="mt-3 text-base font-semibold text-foreground">{{ step.title }}</h3>
              <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {{ step.description }}
              </p>
            </li>
          }
        </ol>
      </section>

      <p class="mt-16 border-t border-border pt-6 text-xs text-muted-foreground">
        © 2026 Arène · Build, compete, win.
      </p>
    </main>
  `,
})
export class LandingComponent {
  protected readonly featured: FixtureChallenge = findChallenge('build-in-public-weekend');

  protected readonly openChallenges: readonly FixtureChallenge[] = CHALLENGES.slice(0, 3);

  protected readonly steps: readonly FlowStep[] = [
    {
      number: '01',
      title: 'Publish the brief',
      description: 'Companies set the challenge, criteria and prize.',
    },
    {
      number: '02',
      title: 'Submit a repository',
      description: 'Builders register solo or as a team, then freeze a commit.',
    },
    {
      number: '03',
      title: 'Get an evaluated result',
      description: 'Automated checks run first, then the jury reviews passing work.',
    },
  ];
}
