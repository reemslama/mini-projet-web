import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideClipboardCheck,
  lucideGavel,
  lucideShieldCheck,
  lucideUpload,
} from '@ng-icons/lucide';

import { ZardButtonComponent } from '@/shared/components/button';

interface HowStep {
  readonly number: string;
  readonly title: string;
  readonly icon: string;
  readonly description: string;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, NgIcon, ZardButtonComponent],
  viewProviders: [
    provideIcons({
      lucideArrowRight,
      lucideClipboardCheck,
      lucideGavel,
      lucideShieldCheck,
      lucideUpload,
    }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="arena-container pb-20 pt-12 lg:pt-20">
      <section
        class="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16"
        aria-labelledby="landing-heading"
      >
        <div class="max-w-xl">
          <h1
            id="landing-heading"
            class="font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            Verified challenges. Real proof.
          </h1>
          <p class="mt-6 max-w-lg text-base text-muted-foreground sm:text-lg">
            Companies publish challenges with acceptance tests. Developers submit repositories, get
            verified, and earn reputation.
          </p>
          <div class="mt-9 flex flex-wrap items-center gap-3">
            <a z-button zSize="lg" routerLink="/challenges">
              Browse challenges
              <ng-icon name="lucideArrowRight" aria-hidden="true" />
            </a>
            <a z-button zType="outline" zSize="lg" routerLink="/leaderboard">View leaderboard</a>
          </div>
        </div>

        <figure
          class="arena-card flex min-h-[320px] flex-col justify-end gap-2 border-dashed p-6 sm:min-h-[420px]"
          aria-label="Product capture placeholder"
        >
          <figcaption class="font-heading text-sm font-semibold text-foreground">
            Product capture slot
          </figcaption>
          <p class="text-sm text-muted-foreground">
            Product capture needed here. No placeholder artwork has been supplied.
          </p>
        </figure>
      </section>

      <section class="mt-24 border-t border-border pt-12" aria-labelledby="how-heading">
        <h2
          id="how-heading"
          class="font-heading text-2xl font-semibold text-foreground sm:text-3xl"
        >
          How it works
        </h2>
        <ol class="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          @for (step of steps; track step.number) {
            <li class="arena-card flex flex-col gap-3 p-5">
              <span class="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <ng-icon [name]="step.icon" aria-hidden="true" />
                {{ step.number }}
              </span>
              <h3 class="font-heading text-base font-semibold text-foreground">{{ step.title }}</h3>
              <p class="text-sm leading-relaxed text-muted-foreground">{{ step.description }}</p>
            </li>
          }
        </ol>
      </section>
    </main>
  `,
})
export class LandingComponent {
  protected readonly steps: readonly HowStep[] = [
    {
      number: '01',
      title: 'Publish',
      icon: 'lucideClipboardCheck',
      description:
        'A company creates a draft challenge with a title, description, enterpriseId and deadline, then sets weighted acceptance criteria and ranked prizes.',
    },
    {
      number: '02',
      title: 'Submit',
      icon: 'lucideUpload',
      description:
        'A developer registers with an applicantType and applicantId, then submits a public repoUrl and branch for the challenge.',
    },
    {
      number: '03',
      title: 'Verify',
      icon: 'lucideShieldCheck',
      description:
        'Each testCommand runs in the sandbox. The verdict records passed, failed and total counts for the submission.',
    },
    {
      number: '04',
      title: 'Judge',
      icon: 'lucideGavel',
      description:
        'Experts score submissions against the criteria, the top three prizes are assigned, and reputation records wins and passed submissions.',
    },
  ];
}
