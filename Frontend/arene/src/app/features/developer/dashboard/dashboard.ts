import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { SubmissionsApi, type Submission } from '@/api-clients/ms3-submissions';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import {
  AppEmptyStateComponent,
  AppErrorStateComponent,
  AppPageHeaderComponent,
  AppStatusBadgeComponent,
} from '@/shared/ui';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardCardComponent } from '@/shared/components/card';

interface ActionTile {
  title: string;
  description: string;
  route: string;
  queryParams?: Record<string, string>;
}

@Component({
  selector: 'app-developer-dashboard',
  imports: [
    RouterLink,
    AppEmptyStateComponent,
    AppErrorStateComponent,
    AppPageHeaderComponent,
    AppStatusBadgeComponent,
    ZardButtonComponent,
    ZardCardComponent,
  ],
  template: `
    <app-page-header
      title="Developer dashboard"
      description="Manage your challenge activity, submissions, and reputation."
    />

    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      @for (tile of tiles; track tile.route) {
        <z-card class="flex h-full flex-col justify-between gap-4 p-5">
          <div class="space-y-2">
            <h2 class="text-base font-semibold text-foreground">{{ tile.title }}</h2>
            <p class="text-sm text-muted-foreground">{{ tile.description }}</p>
          </div>
          <a
            z-button
            zType="outline"
            [routerLink]="tile.route"
            [queryParams]="tile.queryParams"
          >
            Open
          </a>
        </z-card>
      }
    </section>

    <section class="mt-8 space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-semibold text-foreground">Challenge submissions</h2>
          <p class="text-sm text-muted-foreground">
            Recent submissions for the selected challenge context.
          </p>
        </div>
        @if (challengeId()) {
          <button z-button zType="outline" type="button" (click)="loadSubmissions()">
            Refresh
          </button>
        }
      </div>

      @if (!challengeId()) {
        <z-card class="p-5">
          <p class="text-sm text-muted-foreground">
            Provide a <span class="font-medium text-foreground">challengeId</span> query
            parameter to load submissions for a specific challenge. This dashboard does not
            infer challenge context automatically.
          </p>
        </z-card>
      } @else {
        @switch (state()) {
          @case ('loading') {
            <z-card class="p-5">
              <p class="text-sm text-muted-foreground" aria-live="polite">
                Loading submissions...
              </p>
            </z-card>
          }
          @case ('error') {
            <app-error-state
              [message]="error()?.message ?? 'Unable to load submissions.'"
              (retry)="loadSubmissions()"
            />
          }
          @case ('empty') {
            <app-empty-state
              title="No submissions found"
              description="There are no submissions for this challenge yet."
            />
          }
          @case ('success') {
            <div class="overflow-x-auto rounded-lg border border-border">
              <table class="min-w-full text-left text-sm">
                <thead class="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th class="px-4 py-3 font-medium">Submission</th>
                    <th class="px-4 py-3 font-medium">Status</th>
                    <th class="px-4 py-3 font-medium">Branch</th>
                    <th class="px-4 py-3 font-medium">Submitted at</th>
                    <th class="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (submission of submissions(); track submission.id ?? $index) {
                    <tr class="border-t border-border">
                      <td class="px-4 py-3 font-mono text-xs text-foreground">
                        {{ submission.id }}
                      </td>
                      <td class="px-4 py-3">
                        <app-status-badge
                          kind="submission"
                          [value]="submission.status ?? 'DRAFT'"
                        />
                      </td>
                      <td class="px-4 py-3 text-muted-foreground">
                        {{ submission.branch || 'main' }}
                      </td>
                      <td class="px-4 py-3 text-muted-foreground">
                        {{ submission.submittedAt ?? 'Not submitted' }}
                      </td>
                      <td class="px-4 py-3">
                        @if (submission.id) {
                          <a
                            z-button
                            zType="ghost"
                            zSize="sm"
                            [routerLink]="['/dev/submissions', submission.id]"
                          >
                            View
                          </a>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeveloperDashboardComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly submissionsApi = inject(SubmissionsApi);

  readonly challengeId = signal<string | null>(null);
  readonly submissions = signal<Submission[]>([]);
  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);

  readonly tiles: ActionTile[] = [
    {
      title: 'Browse challenges',
      description: 'Explore available challenges and pick one to work on.',
      route: '/challenges',
    },
    {
      title: 'My registrations',
      description: 'Register as a developer or team for a challenge.',
      route: '/dev/registrations',
    },
    {
      title: 'My teams',
      description: 'Create teams and review team details.',
      route: '/dev/teams',
    },
    {
      title: 'My submissions',
      description: 'Start a new submission for a challenge.',
      route: '/dev/submissions/new',
    },
    {
      title: 'Reputation',
      description: 'Open a reputation profile by developer id at /reputation/:id.',
      route: '/dev',
    },
  ];


  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const challengeId = params.get('challengeId');
      this.challengeId.set(challengeId);
      if (challengeId) {
        this.loadSubmissions(challengeId);
      } else {
        this.submissions.set([]);
        this.error.set(null);
        this.state.set('loading');
      }
    });
  }

  loadSubmissions(challengeId = this.challengeId()): void {
    if (!challengeId) {
      return;
    }

    this.state.set('loading');
    this.error.set(null);

    this.submissionsApi
      .list(challengeId)
      .pipe(
        catchError((err: unknown) => {
          this.error.set(this.toApiError(err, 'Unable to load submissions.'));
          this.state.set('error');
          return of(null);
        }),
      )
      .subscribe((result) => {
        if (result === null) {
          return;
        }
        this.submissions.set(result);
        this.state.set(result.length === 0 ? 'empty' : 'success');
      });
  }

  private toApiError(err: unknown, fallback: string): ApiError {
    if (err && typeof err === 'object') {
      const maybe = err as Partial<ApiError> & { error?: { message?: string } };
      const nestedMessage =
        typeof maybe.error === 'object' && maybe.error && 'message' in maybe.error
          ? String((maybe.error as { message?: string }).message ?? '')
          : '';
      return {
        status: typeof maybe.status === 'number' ? maybe.status : 0,
        message:
          typeof maybe.message === 'string' && maybe.message
            ? maybe.message
            : nestedMessage || fallback,
        timestamp: typeof maybe.timestamp === 'string' ? maybe.timestamp : undefined,
        error: typeof maybe.error === 'string' ? maybe.error : undefined,
        path: typeof maybe.path === 'string' ? maybe.path : undefined,
      };
    }
    return { status: 0, message: fallback };
  }
}
