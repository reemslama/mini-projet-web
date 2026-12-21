import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import {
  CHALLENGES,
  MONITORING_APPLICATIONS,
  MONITORING_JURY,
  MONITORING_SUBMISSIONS,
  findChallenge,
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
  UiTabsComponent,
  type UiNoticeTone,
  type UiTab,
} from '@/shared/ui/kit';

type ApplicationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

interface ApplicationRow {
  readonly id: string;
  readonly applicant: string;
  readonly date: string;
  readonly status: ApplicationStatus;
}

interface Decision {
  readonly id: string;
  readonly action: 'accept' | 'reject';
}

interface MonitoringNotice {
  readonly text: string;
  readonly tone: UiNoticeTone;
}

function padCount(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

@Component({
  selector: 'app-company-monitoring',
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
    UiTabsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold tracking-tight text-foreground">Challenge monitoring</h1>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>{{ selected().title }}</span>
          <span aria-hidden="true">·</span>
          <ui-badge [tone]="selected().statusTone">{{ selected().status }}</ui-badge>
        </p>
      </div>
      <div class="w-full sm:w-auto">
        <label for="challenge-select" class="sr-only">Challenge</label>
        <select
          id="challenge-select"
          (change)="onChallengeChange($event)"
          class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline sm:w-64"
        >
          @for (challenge of challenges; track challenge.id) {
            <option [value]="challenge.id" [selected]="challenge.id === selected().id">
              {{ challenge.title }}
            </option>
          }
        </select>
      </div>
    </header>

    @if (notice(); as currentNotice) {
      <div class="mb-4">
        <ui-notice [tone]="currentNotice.tone">{{ currentNotice.text }}</ui-notice>
      </div>
    }

    <ui-metric-rail class="mb-5">
      <ui-metric [value]="metrics().applications" label="Applications" />
      <ui-metric [value]="metrics().accepted" label="Accepted" />
      <ui-metric [value]="metrics().submissions" label="Submissions" />
      <ui-metric [value]="metrics().passed" label="Passed" tone="primary" />
    </ui-metric-rail>

    <ui-card [padded]="false">
      <div class="px-2 pt-1">
        <ui-tabs
          [tabs]="tabs"
          [active]="activeTab()"
          (activeChange)="onTabChange($event)"
          ariaLabel="Challenge monitoring sections"
        />
      </div>

      @switch (activeTab()) {
        @case ('applications') {
          <div id="applications" role="tabpanel" aria-labelledby="tab-applications" tabindex="0">
            <ui-table caption="Applications for the selected challenge">
              <thead>
                <tr>
                  <th scope="col">Applicant</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (row of applications(); track row.id) {
                  <tr>
                    <td class="font-medium text-foreground">{{ row.applicant }}</td>
                    <td class="text-muted-foreground">{{ row.date }}</td>
                    <td>
                      @switch (row.status) {
                        @case ('PENDING') {
                          <ui-badge tone="amber">PENDING</ui-badge>
                        }
                        @case ('ACCEPTED') {
                          <ui-badge tone="green">ACCEPTED</ui-badge>
                        }
                        @case ('REJECTED') {
                          <ui-badge tone="red">REJECTED</ui-badge>
                        }
                      }
                    </td>
                    <td>
                      @if (row.status === 'PENDING') {
                        <div class="flex flex-wrap items-center gap-3">
                          <button
                            uiButton
                            variant="link"
                            size="sm"
                            type="button"
                            [attr.aria-label]="'Accept ' + row.applicant"
                            (click)="openDecision(row.id, 'accept')"
                          >
                            Accept
                          </button>
                          <button
                            uiButton
                            variant="link"
                            size="sm"
                            type="button"
                            class="text-secondary-text!"
                            [attr.aria-label]="'Reject ' + row.applicant"
                            (click)="openDecision(row.id, 'reject')"
                          >
                            Reject
                          </button>
                        </div>
                      } @else {
                        <a
                          uiButton
                          variant="link"
                          size="sm"
                          [routerLink]="['/challenges', selected().id]"
                          [attr.aria-label]="'View ' + row.applicant"
                        >
                          View
                        </a>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </ui-table>
          </div>
        }

        @case ('submissions') {
          <div id="submissions" role="tabpanel" aria-labelledby="tab-submissions" tabindex="0">
            <ui-table caption="Submissions for the selected challenge">
              <thead>
                <tr>
                  <th scope="col">Repository</th>
                  <th scope="col">Team</th>
                  <th scope="col">Date</th>
                  <th scope="col">Verdict</th>
                  <th scope="col">Similarity</th>
                </tr>
              </thead>
              <tbody>
                @for (submission of submissions; track submission.id) {
                  <tr>
                    <td class="font-mono text-xs text-foreground">{{ submission.repo }}</td>
                    <td>{{ submission.team }}</td>
                    <td class="text-muted-foreground">{{ submission.date }}</td>
                    <td>
                      <ui-badge tone="green">{{ submission.verdict }}</ui-badge>
                    </td>
                    <td>
                      @if (submission.similarity === 'Flagged') {
                        <ui-badge tone="amber">Flagged</ui-badge>
                      } @else {
                        <span class="text-muted-foreground" aria-label="No similarity flag">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </ui-table>
          </div>
        }

        @case ('jury') {
          <div id="jury" role="tabpanel" aria-labelledby="tab-jury" tabindex="0">
            <ui-table caption="Jury members for the selected challenge">
              <thead>
                <tr>
                  <th scope="col">Evaluator</th>
                  <th scope="col">Role</th>
                  <th scope="col">Evaluations</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (member of jury; track member.name) {
                  <tr>
                    <td class="font-medium text-foreground">{{ member.name }}</td>
                    <td>{{ member.role }}</td>
                    <td class="font-mono">{{ member.evaluations }}</td>
                    <td>
                      <ui-badge [tone]="member.status === 'Active' ? 'green' : 'neutral'">
                        {{ member.status }}
                      </ui-badge>
                    </td>
                  </tr>
                }
              </tbody>
            </ui-table>
          </div>
        }
      }
    </ui-card>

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
export class CompanyMonitoringComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly challenges = CHALLENGES;
  readonly submissions = MONITORING_SUBMISSIONS;
  readonly jury = MONITORING_JURY;
  readonly tabs: readonly UiTab[] = [
    { id: 'applications', label: 'Applications' },
    { id: 'submissions', label: 'Submissions' },
    { id: 'jury', label: 'Jury' },
  ];

  readonly challengeId = signal('ai-tomorrow');
  readonly activeTab = signal('applications');
  readonly applications = signal<readonly ApplicationRow[]>(
    MONITORING_APPLICATIONS.map(row => ({ ...row })),
  );
  readonly decision = signal<Decision | null>(null);
  readonly decisionOpen = signal(false);
  readonly notice = signal<MonitoringNotice | null>(null);

  readonly selected = computed(() => findChallenge(this.challengeId()));
  readonly metrics = computed(() => {
    const challenge = this.selected();
    if (challenge.id === 'ai-tomorrow') {
      return { applications: '14', accepted: '11', submissions: '08', passed: '06' };
    }
    const accepted = Math.max(0, challenge.teams - 3);
    const submissions = challenge.submissions;
    const passed = Math.min(submissions, Math.max(0, submissions - 2));
    return {
      applications: padCount(challenge.teams),
      accepted: padCount(accepted),
      submissions: padCount(submissions),
      passed: padCount(passed),
    };
  });

  private readonly decisionRow = computed(() => {
    const decision = this.decision();
    return decision ? this.applications().find(row => row.id === decision.id) : undefined;
  });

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
    return decision.action === 'accept'
      ? `${row.applicant} will be accepted for ${this.selected().title} and can start submitting.`
      : `${row.applicant} will be rejected for ${this.selected().title}. This decision is recorded on the application.`;
  });

  readonly decisionConfirmLabel = computed(() =>
    this.decision()?.action === 'reject' ? 'Reject' : 'Accept',
  );

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const challenge = params.get('challenge');
      if (challenge) {
        this.challengeId.set(findChallenge(challenge).id);
      }
      const tab = params.get('tab');
      if (tab && this.tabs.some(entry => entry.id === tab)) {
        this.activeTab.set(tab);
      } else {
        this.activeTab.set('applications');
      }
    });
  }

  onChallengeChange(event: Event): void {
    const id = findChallenge((event.target as HTMLSelectElement).value).id;
    this.challengeId.set(id);
    this.notice.set(null);
    this.decision.set(null);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { challenge: id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  onTabChange(tab: string): void {
    this.activeTab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  openDecision(id: string, action: 'accept' | 'reject'): void {
    this.decision.set({ id, action });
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

    const status: ApplicationStatus = decision.action === 'accept' ? 'ACCEPTED' : 'REJECTED';
    this.applications.update(rows =>
      rows.map(current => (current.id === decision.id ? { ...current, status } : current)),
    );
    this.notice.set(
      decision.action === 'accept'
        ? { text: `${row.applicant} accepted for ${this.selected().title}.`, tone: 'success' }
        : { text: `${row.applicant} rejected for ${this.selected().title}.`, tone: 'neutral' },
    );
    this.decision.set(null);
  }
}
