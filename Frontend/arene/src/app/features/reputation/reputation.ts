import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

import { PROFILE } from '@/core/data/arena-fixtures';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiCardComponent,
  UiMetricComponent,
  UiProgressComponent,
} from '@/shared/ui/kit';

@Component({
  selector: 'app-reputation',
  imports: [
    UiAvatarComponent,
    UiBadgeComponent,
    UiCardComponent,
    UiMetricComponent,
    UiProgressComponent,
  ],
  template: `
    <div class="space-y-4">
      <header class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex min-w-0 items-center gap-3">
          <ui-avatar [initials]="profile.initials" size="lg" />
          <div class="min-w-0">
            <h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {{ profile.name }}
            </h1>
            <p class="mt-1 text-sm text-muted-foreground">
              {{ profile.role }} · Rank #{{ profile.rank }} globally
            </p>
          </div>
        </div>
        <div class="w-full sm:w-36 sm:shrink-0">
          <ui-metric [value]="profile.reputation" label="Reputation" tone="primary" />
        </div>
      </header>

      <div class="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div class="space-y-4">
          <ui-card [padded]="false" class="overflow-hidden">
            <div class="px-5 pb-1 pt-4">
              <h2 class="text-base font-semibold text-foreground">Earned badges</h2>
            </div>
            <div class="grid grid-cols-2 gap-2.5 px-5 pb-5 pt-2">
              @for (badge of profile.badges; track badge.label) {
                <div
                  [class]="
                    badge.locked
                      ? 'flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-surface-dim p-3 text-center'
                      : 'flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-card p-3 text-center'
                  "
                >
                  @if (badge.locked) {
                    <ui-badge tone="neutral">Locked</ui-badge>
                    <p class="text-xs text-muted-foreground">{{ badge.meta }}</p>
                  } @else {
                    <strong class="text-xs font-semibold text-foreground">{{ badge.label }}</strong>
                    <p class="text-xs text-muted-foreground">{{ badge.meta }}</p>
                  }
                </div>
              }
            </div>
          </ui-card>

          <ui-card>
            <h2 class="text-base font-semibold text-foreground">Skills</h2>
            <div class="mt-4 space-y-4">
              @for (skill of profile.skills; track skill.label) {
                <div>
                  <div class="mb-1.5 flex items-center justify-between gap-3">
                    <span class="text-sm font-medium text-foreground">{{ skill.label }}</span>
                    <span class="font-mono text-xs text-muted-foreground">{{ skill.value }}</span>
                  </div>
                  <ui-progress
                    [value]="skill.value"
                    [tone]="skill.tone"
                    [label]="skill.label + ' proficiency'"
                  />
                </div>
              }
            </div>
          </ui-card>
        </div>

        <div class="space-y-4">
          <ui-card [padded]="false" class="overflow-hidden">
            <div class="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
              <h2 class="text-base font-semibold text-foreground">Global ranking</h2>
              <span
                class="inline-flex items-center rounded-full border border-border bg-soft px-2.5 py-1 text-xs font-medium text-primary-pressed"
              >
                All skills
              </span>
            </div>
            <ul class="px-5">
              @for (entry of profile.ranking; track entry.rank) {
                <li
                  class="flex items-center justify-between gap-3 border-b border-border-subtle py-3 last:border-b-0"
                >
                  <div class="min-w-0">
                    <strong
                      [class]="
                        entry.rank === profile.rank
                          ? 'block text-sm font-semibold text-primary'
                          : 'block text-sm font-semibold text-foreground'
                      "
                    >
                      {{ entry.rank }}. {{ entry.name }}
                    </strong>
                    <span class="mt-0.5 block text-xs text-muted-foreground">{{ entry.skill }}</span>
                  </div>
                  <span class="font-mono text-sm font-semibold text-foreground">
                    {{ entry.score }}
                  </span>
                </li>
              }
            </ul>
          </ui-card>

          <ui-card [padded]="false" class="overflow-hidden">
            <div class="px-5 pb-1 pt-4">
              <h2 class="text-base font-semibold text-foreground">Challenge history</h2>
            </div>
            <ul class="px-5">
              @for (item of profile.history; track item.challenge) {
                <li
                  class="flex items-center justify-between gap-3 border-b border-border-subtle py-3 last:border-b-0"
                >
                  <div class="min-w-0">
                    <strong class="block text-sm font-semibold text-foreground">
                      {{ item.challenge }}
                    </strong>
                    <span class="mt-0.5 block text-xs text-muted-foreground">{{ item.detail }}</span>
                  </div>
                  <strong
                    [class]="
                      item.highlight
                        ? 'font-mono text-sm font-semibold text-warning'
                        : 'font-mono text-sm font-semibold text-foreground'
                    "
                  >
                    {{ item.prize }}
                  </strong>
                </li>
              }
            </ul>
          </ui-card>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReputationComponent {
  private readonly route = inject(ActivatedRoute);

  readonly profileId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? 'me')),
    { initialValue: 'me' },
  );

  readonly profile = PROFILE;
}
