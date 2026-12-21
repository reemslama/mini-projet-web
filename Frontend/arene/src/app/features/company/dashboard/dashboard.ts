import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  COMPANY_APPLICATIONS,
  COMPANY_CHALLENGES,
} from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiDialogComponent,
  UiMetricComponent,
  UiMetricRailComponent,
  UiNoticeComponent,
  UiTableComponent,
  type UiNoticeTone,
} from '@/shared/ui/kit';

type ApplicationStatus = 'pending' | 'accepted' | 'rejected';

interface ApplicationRow {
  readonly applicant: string;
  readonly detail: string;
  readonly status: ApplicationStatus;
}

interface Decision {
  readonly index: number;
  readonly action: 'accept' | 'reject';
}

interface DashboardNotice {
  readonly text: string;
  readonly tone: UiNoticeTone;
}

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiDialogComponent,
    UiMetricComponent,
    UiMetricRailComponent,
    UiNoticeComponent,
    UiTableComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold tracking-tight text-foreground">Company dashboard</h1>
        <p class="mt-1 text-sm text-muted-foreground">Decisions waiting on you.</p>
      </div>
      <a uiButton variant="primary" routerLink="/company/challenges/new">Create challenge</a>
    </header>

    @if (notice(); as currentNotice) {
      <div class="mb-4">
        <ui-notice [tone]="currentNotice.tone">{{ currentNotice.text }}</ui-notice>
      </div>
    }

    <div class="grid gap-4 lg:grid-cols-12 lg:items-start">
      <div class="min-w-0 lg:col-span-7">
        <ui-card>
          <div class="mb-1 flex items-baseline justify-between gap-3">
            <h2 class="text-base font-semibold text-foreground">Applications to decide</h2>
            <span class="text-xs text-muted-foreground">3 newest</span>
          </div>
          <ul class="divide-y divide-border-subtle">
            @for (row of applications(); track row.applicant; let i = $index) {
              <li class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-foreground">{{ row.applicant }}</p>
                  <p class="text-xs text-muted-foreground">{{ row.detail }}</p>
                </div>
                @switch (row.status) {
                  @case ('pending') {
                    <div class="flex shrink-0 items-center gap-3">
                      <button
                        uiButton
                        variant="link"
                        size="sm"
                        type="button"
                        (click)="openDecision(i, 'accept')"
                      >
                        Accept
                      </button>
                      <button
                        uiButton
                        variant="link"
                        size="sm"
                        type="button"
                        class="text-secondary-text!"
                        (click)="openDecision(i, 'reject')"
                      >
                        Reject
                      </button>
                    </div>
                  }
                  @case ('accepted') {
                    <ui-badge tone="green">ACCEPTED</ui-badge>
                  }
                  @case ('rejected') {
                    <ui-badge tone="red">REJECTED</ui-badge>
                  }
                }
              </li>
            }
          </ul>
        </ui-card>
      </div>

      <div class="min-w-0 lg:col-span-5">
        <ui-metric-rail class="[&>div]:grid-cols-2">
          <ui-metric value="05" label="Active challenges" tone="primary" />
          <ui-metric value="23" label="Pending applications" />
          <ui-metric value="11" label="To review" />
          <ui-metric value="€18k" label="Committed prizes" />
        </ui-metric-rail>
      </div>
    </div>

    <div
      id="challenges"
      class="mt-4 scroll-mt-6 rounded-xl"
      [class.ring-2]="view() === 'challenges'"
      [class.ring-primary]="view() === 'challenges'"
      [class.ring-offset-2]="view() === 'challenges'"
    >
      <ui-card [padded]="false">
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <h2 class="text-base font-semibold text-foreground">My challenges</h2>
          @if (view() === 'challenges') {
            <ui-badge tone="violet">Focused from sidebar</ui-badge>
          }
        </div>
        <ui-table caption="My challenges">
          <thead>
            <tr>
              <th scope="col">Challenge</th>
              <th scope="col">Status</th>
              <th scope="col">Apps</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (challenge of challenges; track challenge.id) {
              <tr>
                <td class="font-medium text-foreground">{{ challenge.title }}</td>
                <td>
                  <ui-badge [tone]="challenge.tone">{{ challenge.status }}</ui-badge>
                </td>
                <td class="font-mono">{{ challenge.applications }}</td>
                <td>
                  @if (challenge.status === 'Draft') {
                    <a
                      uiButton
                      variant="link"
                      size="sm"
                      [routerLink]="['/company/challenges', challenge.id, 'edit']"
                    >
                      Edit
                    </a>
                  } @else {
                    <a
                      uiButton
                      variant="link"
                      size="sm"
                      [routerLink]="['/company/monitoring']"
                      [queryParams]="{ challenge: challenge.id }"
                    >
                      Monitoring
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
      [open]="decisionOpen()"
      (openChange)="decisionOpen.set($event)"
      [title]="decisionTitle()"
      [description]="decisionDescription()"
      [confirmLabel]="decisionConfirmLabel()"
      [tone]="decision()?.action === 'reject' ? 'danger' : 'primary'"
      (confirmed)="confirmDecision()"
      (cancelled)="cancelDecision()"
    />
  `,
})
export class CompanyDashboardComponent {
  private readonly route = inject(ActivatedRoute);

  readonly challenges = COMPANY_CHALLENGES;
  readonly view = signal<'overview' | 'challenges'>('overview');
  readonly applications = signal<readonly ApplicationRow[]>(
    COMPANY_APPLICATIONS.map(row => ({ ...row })),
  );
  readonly decision = signal<Decision | null>(null);
  readonly decisionOpen = signal(false);
  readonly notice = signal<DashboardNotice | null>(null);

  readonly decisionTitle = computed(() => {
    const row = this.decisionRow();
    const decision = this.decision();
    if (!row || !decision) {
      return '';
    }
    return `${decision.action === 'accept' ? 'Accept' : 'Reject'} ${row.applicant}?`;
  });

  readonly decisionDescription = computed(() => {
    const row = this.decisionRow();
    const decision = this.decision();
    if (!row || !decision) {
      return '';
    }
    const challenge = row.detail.split(' · ')[0] ?? row.detail;
    return decision.action === 'accept'
      ? `${row.applicant} will be accepted for ${challenge} and can start submitting.`
      : `${row.applicant} will be rejected for ${challenge}. This decision is recorded on the application.`;
  });

  readonly decisionConfirmLabel = computed(() =>
    this.decision()?.action === 'reject' ? 'Reject' : 'Accept',
  );

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.view.set(params.get('view') === 'challenges' ? 'challenges' : 'overview');
    });
  }

  private readonly decisionRow = computed(() => {
    const decision = this.decision();
    return decision ? this.applications()[decision.index] : undefined;
  });

  openDecision(index: number, action: 'accept' | 'reject'): void {
    this.decision.set({ index, action });
    this.decisionOpen.set(true);
  }

  cancelDecision(): void {
    this.decision.set(null);
  }

  confirmDecision(): void {
    const decision = this.decision();
    const row = this.decisionRow();
    if (!decision || !row) {
      this.decision.set(null);
      return;
    }

    const status: ApplicationStatus = decision.action === 'accept' ? 'accepted' : 'rejected';
    this.applications.update(rows =>
      rows.map((current, index) => (index === decision.index ? { ...current, status } : current)),
    );

    const challenge = row.detail.split(' · ')[0] ?? row.detail;
    this.notice.set(
      decision.action === 'accept'
        ? { text: `${row.applicant} accepted for ${challenge}.`, tone: 'success' }
        : { text: `${row.applicant} rejected for ${challenge}.`, tone: 'neutral' },
    );
    this.decision.set(null);
  }
}
