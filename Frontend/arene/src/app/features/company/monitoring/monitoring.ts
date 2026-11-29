import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { firstValueFrom } from 'rxjs';

import { ParticipantsApi, type Application } from '@/api-clients/ms2-participants';
import { SubmissionsApi, type Submission } from '@/api-clients/ms3-submissions';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import {
  ZardTableBodyComponent,
  ZardTableCellComponent,
  ZardTableComponent,
  ZardTableHeadComponent,
  ZardTableHeaderComponent,
  ZardTableRowComponent,
} from '@/shared/components/table';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge';

function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null && 'status' in error && 'message' in error) {
    const candidate = error as Partial<ApiError>;
    if (typeof candidate.status === 'number' && typeof candidate.message === 'string') {
      return { status: candidate.status, message: candidate.message };
    }
  }

  return {
    status: 0,
    message: error instanceof Error ? error.message : 'Monitoring data could not be loaded.',
  };
}

@Component({
  selector: 'app-company-monitoring',
  standalone: true,
  imports: [
    ZardTableBodyComponent,
    ZardTableCellComponent,
    ZardTableComponent,
    ZardTableHeadComponent,
    ZardTableHeaderComponent,
    ZardTableRowComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Challenge monitoring"
      description="Applications and submissions for one challenge."
      [backLink]="'/company'"
      backLabel="Dashboard"
    />

    <div
      role="note"
      class="arena-surface mb-5 border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-muted-foreground"
    >
      <p class="font-medium text-foreground">Contract gap: no display names on applications</p>
      <p class="mt-1">
        The Application contract exposes applicantId and applicantType only. There is no display
        name field and no endpoint in these contracts that resolves an applicant id to a name.
      </p>
    </div>

    @switch (state()) {
      @case ('loading') {
        <div
          role="status"
          class="arena-surface border px-4 py-8 text-center text-sm text-muted-foreground"
        >
          Loading applications and submissions...
        </div>
      }
      @case ('error') {
        <app-error-state [error]="error()" (retry)="load()" />
      }
      @case ('empty') {
        <app-empty-state
          title="No activity yet"
          message="This challenge has no applications and no submissions in the contract responses."
        />
      }
      @case ('success') {
        <div class="grid gap-6 xl:grid-cols-2">
          <section aria-labelledby="applications-heading" class="arena-surface min-w-0 border p-4">
            <div class="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="applications-heading" class="font-heading text-lg font-semibold">
                Applications
              </h2>
              <span class="text-xs text-muted-foreground">{{ applications().length }} total</span>
            </div>
            <div class="overflow-x-auto">
              <table z-table class="w-full text-left text-sm">
                <thead z-table-header>
                  <tr z-table-row>
                    <th z-table-head scope="col">Applicant id</th>
                    <th z-table-head scope="col">Type</th>
                    <th z-table-head scope="col">Status</th>
                    <th z-table-head scope="col">Registered</th>
                  </tr>
                </thead>
                <tbody z-table-body>
                  @for (application of applications(); track application.id ?? $index) {
                    <tr z-table-row>
                      <td
                        z-table-cell
                        class="arena-mono max-w-48 truncate"
                        [title]="application.applicantId"
                      >
                        {{ application.applicantId }}
                      </td>
                      <td z-table-cell>{{ application.applicantType }}</td>
                      <td z-table-cell>
                        <app-status-badge
                          kind="application"
                          [value]="application.status ?? 'PENDING'"
                        />
                      </td>
                      <td z-table-cell>{{ formatDate(application.registeredAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="submissions-heading" class="arena-surface min-w-0 border p-4">
            <div class="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="submissions-heading" class="font-heading text-lg font-semibold">
                Submissions
              </h2>
              <span class="text-xs text-muted-foreground">{{ submissions().length }} total</span>
            </div>
            <div class="overflow-x-auto">
              <table z-table class="w-full text-left text-sm">
                <thead z-table-header>
                  <tr z-table-row>
                    <th z-table-head scope="col">Submission</th>
                    <th z-table-head scope="col">Status</th>
                    <th z-table-head scope="col">Repository</th>
                    <th z-table-head scope="col">Submitted</th>
                  </tr>
                </thead>
                <tbody z-table-body>
                  @for (submission of submissions(); track submission.id ?? $index) {
                    <tr z-table-row>
                      <td
                        z-table-cell
                        class="arena-mono max-w-40 truncate"
                        [title]="submission.id ?? ''"
                      >
                        {{ submission.id ?? 'no id' }}
                      </td>
                      <td z-table-cell>
                        <app-status-badge
                          kind="submission"
                          [value]="submission.status ?? 'DRAFT'"
                        />
                      </td>
                      <td z-table-cell class="max-w-48 truncate" [title]="submission.repoUrl">
                        {{ submission.repoUrl }}
                      </td>
                      <td z-table-cell>{{ formatDate(submission.submittedAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <p class="mt-3 text-xs text-muted-foreground">
              Open the expert review screen to see the verification verdict and similarity report.
            </p>
          </section>
        </div>
      }
    }
  `,
})
export class CompanyMonitoringComponent {
  private readonly participants = inject(ParticipantsApi);
  private readonly submissionsApi = inject(SubmissionsApi);
  private readonly route = inject(ActivatedRoute);

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly applications = signal<Application[]>([]);
  readonly submissions = signal<Submission[]>([]);
  readonly challengeId = signal<string | null>(
    this.route.snapshot.queryParamMap.get('challengeId'),
  );

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const challengeId = this.challengeId();
    if (!challengeId) {
      this.error.set({
        status: 0,
        message:
          'Missing challengeId query parameter. Open this page from a challenge on the dashboard.',
      });
      this.state.set('error');
      return;
    }

    this.state.set('loading');
    this.error.set(null);

    try {
      const [applications, submissions] = await Promise.all([
        firstValueFrom(this.participants.listApplications(challengeId)),
        firstValueFrom(this.submissionsApi.list(challengeId)),
      ]);
      this.applications.set(applications);
      this.submissions.set(submissions);
      this.state.set(applications.length || submissions.length ? 'success' : 'empty');
    } catch (unknownError) {
      this.error.set(toApiError(unknownError));
      this.applications.set([]);
      this.submissions.set([]);
      this.state.set('error');
    }
  }

  formatDate(value: string | null | undefined): string {
    if (!value) {
      return 'not recorded';
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'not recorded' : date.toLocaleString();
  }
}
