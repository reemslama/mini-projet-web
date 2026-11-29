import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { firstValueFrom } from 'rxjs';

import { ChallengesApi, type Challenge } from '@/api-clients/ms1-challenges';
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
    message: error instanceof Error ? error.message : 'The review queue could not be loaded.',
  };
}

@Component({
  selector: 'app-expert-queue',
  standalone: true,
  imports: [
    RouterLink,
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
      title="Review queue"
      description="Passed submissions waiting for expert scoring."
    />

    <div
      role="note"
      class="arena-surface mb-5 border border-info/25 bg-info/5 px-4 py-3 text-sm text-muted-foreground"
    >
      <p class="font-medium text-foreground">Contract rule: only PASS verdicts are evaluable</p>
      <p class="mt-1">
        This queue requests submissions with the PASSED status filter. Evaluation creation rejects
        any submission whose verification verdict is not PASS.
      </p>
    </div>

    @switch (state()) {
      @case ('loading') {
        <div
          role="status"
          class="arena-surface border px-4 py-8 text-center text-sm text-muted-foreground"
        >
          Loading the review queue...
        </div>
      }
      @case ('error') {
        <app-error-state
          [error]="error()"
          title="The review queue could not be loaded"
          (retry)="load()"
        />
      }
      @case ('empty') {
        <app-empty-state
          title="Nothing to review"
          message="Only submissions with a PASS verdict are evaluable. No PASSED submission was returned for this challenge."
        />
      }
      @case ('success') {
        @if (challenge(); as current) {
          <p class="mb-3 text-sm text-muted-foreground">
            Challenge: <span class="font-medium text-foreground">{{ current.title }}</span>
            <span class="arena-mono ml-2 text-xs">{{ current.id }}</span>
          </p>
        }

        <section aria-labelledby="queue-heading" class="arena-surface overflow-hidden border">
          <h2 id="queue-heading" class="sr-only">Submissions available for review</h2>
          <div class="overflow-x-auto">
            <table z-table class="w-full text-left text-sm">
              <thead z-table-header>
                <tr z-table-row>
                  <th z-table-head scope="col">Submission</th>
                  <th z-table-head scope="col">Applicant id</th>
                  <th z-table-head scope="col">Repository</th>
                  <th z-table-head scope="col">Status</th>
                  <th z-table-head scope="col">Submitted</th>
                  <th z-table-head scope="col"><span class="sr-only">Action</span></th>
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
                    <td
                      z-table-cell
                      class="arena-mono max-w-40 truncate"
                      [title]="submission.applicantId"
                    >
                      {{ submission.applicantId }}
                    </td>
                    <td z-table-cell class="max-w-52 truncate" [title]="submission.repoUrl">
                      {{ submission.repoUrl }}
                    </td>
                    <td z-table-cell>
                      <app-status-badge kind="submission" [value]="submission.status ?? 'PASSED'" />
                    </td>
                    <td z-table-cell>{{ formatDate(submission.submittedAt) }}</td>
                    <td z-table-cell class="text-right">
                      <a
                        z-button
                        zType="outline"
                        zSize="sm"
                        [routerLink]="['/expert/review', submission.id]"
                        [queryParams]="{ challengeId: challengeId() }"
                      >
                        Review
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    }
  `,
})
export class ExpertQueueComponent {
  private readonly submissionsApi = inject(SubmissionsApi);
  private readonly challengesApi = inject(ChallengesApi);
  private readonly route = inject(ActivatedRoute);

  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly submissions = signal<Submission[]>([]);
  readonly challenge = signal<Challenge | null>(null);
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
        message: 'Missing challengeId query parameter. Open the queue from a challenge link.',
      });
      this.state.set('error');
      return;
    }

    this.state.set('loading');
    this.error.set(null);

    try {
      const [submissions, challenge] = await Promise.all([
        firstValueFrom(this.submissionsApi.list(challengeId, 'PASSED')),
        firstValueFrom(this.challengesApi.get(challengeId)),
      ]);
      this.submissions.set(submissions);
      this.challenge.set(challenge);
      this.state.set(submissions.length ? 'success' : 'empty');
    } catch (unknownError) {
      this.error.set(toApiError(unknownError));
      this.submissions.set([]);
      this.challenge.set(null);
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
