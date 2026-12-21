import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import {
  ADMIN_DISPUTES,
  ADMIN_METRICS,
  EVALUATORS,
  PROFILE,
  SYSTEM_HEALTH,
} from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiCardComponent,
  UiMetricComponent,
  UiMetricRailComponent,
  UiTableComponent,
} from '@/shared/ui/kit';

type AdminSection = 'overview' | 'users' | 'disputes';

const USER_DIRECTORY = [
  { name: PROFILE.name, role: PROFILE.role, detail: PROFILE.email },
  ...EVALUATORS.map(evaluator => ({
    name: evaluator.name,
    role: 'Evaluator',
    detail: `${evaluator.evaluations} evaluations`,
  })),
] as const;

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [
    UiBadgeComponent,
    UiCardComponent,
    UiMetricComponent,
    UiMetricRailComponent,
    UiTableComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5">
      <h1 class="text-2xl font-bold tracking-tight text-foreground">Administration</h1>
      <p class="mt-1 text-sm text-muted-foreground">Moderation queue and platform health.</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div
        id="disputes"
        class="scroll-mt-6 rounded-xl"
        [class.ring-2]="section() === 'disputes'"
        [class.ring-primary]="section() === 'disputes'"
        [class.ring-offset-2]="section() === 'disputes'"
      >
        <ui-card>
          <div class="mb-1 flex items-baseline justify-between gap-3">
            <h2 class="text-base font-semibold text-foreground">Open disputes</h2>
            <span class="text-xs text-muted-foreground">{{ disputes.length }} cases</span>
          </div>
          <ul class="divide-y divide-border-subtle">
            @for (dispute of disputes; track dispute.id) {
              <li class="flex items-center justify-between gap-4 py-3">
                <div class="min-w-0">
                  <p class="font-mono text-sm font-semibold text-foreground">{{ dispute.id }}</p>
                  <p class="text-xs text-muted-foreground">{{ dispute.detail }}</p>
                </div>
                <ui-badge [tone]="dispute.tone">{{ dispute.status }}</ui-badge>
              </li>
            }
          </ul>
        </ui-card>
      </div>

      <div class="flex min-w-0 flex-col gap-4">
        <ui-metric-rail class="[&>div]:grid-cols-2">
          @for (metric of metrics; track metric.label) {
            <ui-metric [value]="metric.value" [label]="metric.label" />
          }
        </ui-metric-rail>

        <ui-card>
          <h2 class="text-base font-semibold text-foreground">System health</h2>
          <ul class="mt-1 divide-y divide-border-subtle">
            @for (service of health; track service.name) {
              <li class="flex items-center justify-between gap-4 py-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-foreground">{{ service.name }}</p>
                  <p class="text-xs text-muted-foreground">{{ service.detail }}</p>
                </div>
                <ui-badge [tone]="service.tone">{{ service.status }}</ui-badge>
              </li>
            }
          </ul>
        </ui-card>
      </div>
    </div>

    @if (section() === 'users') {
      <section id="users" aria-labelledby="users-heading" class="mt-4 scroll-mt-6">
        <ui-card [padded]="false">
          <div class="flex flex-wrap items-baseline justify-between gap-3 px-4 py-3.5">
            <h2 id="users-heading" class="text-base font-semibold text-foreground">
              Users directory
            </h2>
            <span class="text-xs text-muted-foreground">{{ usersMetric() }} accounts</span>
          </div>
          <ui-table caption="Users directory">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Role</th>
                <th scope="col">Detail</th>
              </tr>
            </thead>
            <tbody>
              @for (user of userDirectory; track user.name) {
                <tr>
                  <td class="font-medium text-foreground">{{ user.name }}</td>
                  <td>
                    <ui-badge [tone]="user.role === 'Developer' ? 'violet' : 'blue'">
                      {{ user.role }}
                    </ui-badge>
                  </td>
                  <td class="text-muted-foreground">{{ user.detail }}</td>
                </tr>
              }
            </tbody>
          </ui-table>
        </ui-card>
      </section>
    }
  `,
})
export class AdminOverviewComponent {
  private readonly route = inject(ActivatedRoute);

  readonly disputes = ADMIN_DISPUTES;
  readonly metrics = ADMIN_METRICS;
  readonly health = SYSTEM_HEALTH;
  readonly userDirectory = USER_DIRECTORY;
  readonly section = signal<AdminSection>('overview');

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const value = params.get('section');
      this.section.set(value === 'users' || value === 'disputes' ? value : 'overview');
    });
  }

  usersMetric(): string {
    return ADMIN_METRICS.find(metric => metric.label === 'Users')?.value ?? '';
  }
}
