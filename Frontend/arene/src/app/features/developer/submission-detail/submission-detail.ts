import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { SUBMISSION_DETAIL } from '@/core/data/arena-fixtures';
import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiMetricComponent,
  UiNoticeComponent,
  UiProgressComponent,
  UiTimelineComponent,
} from '@/shared/ui/kit';

@Component({
  selector: 'app-developer-submission-detail',
  imports: [
    RouterLink,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiMetricComponent,
    UiNoticeComponent,
    UiProgressComponent,
    UiTimelineComponent,
  ],
  template: `
    <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="min-w-0">
        <p class="text-xs font-medium text-secondary-text">Submissions / fraud-api</p>
        <div class="mt-1 flex flex-wrap items-center gap-2">
          <h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {{ detail.title }}
          </h1>
          <ui-badge [tone]="detail.statusTone">{{ detail.status }}</ui-badge>
        </div>
        <p class="mt-1 text-sm text-muted-foreground">
          {{ detail.challenge }} · commit frozen for verification
        </p>
      </div>
      <button uiButton variant="secondary" type="button" class="self-start" (click)="refresh()">
        Refresh
      </button>
    </header>

    @for (view of detailViews; track refreshKey()) {
      <div class="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
        <div class="space-y-4">
          <ui-card [padded]="false" class="overflow-hidden">
            <div class="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
              <h2 class="text-base font-semibold text-foreground">Repository</h2>
              <span class="text-xs text-muted-foreground">Frozen commit</span>
            </div>
            <div class="px-5 pb-4 pt-2">
              <a
                [href]="view.repoUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-block max-w-full text-sm font-semibold break-all text-primary underline-offset-4 hover:underline"
              >
                {{ repoLabel }}
              </a>
              <p class="mt-2 font-mono text-xs leading-relaxed break-all text-muted-foreground">
                {{ view.commitSha }}
              </p>
            </div>
          </ui-card>

          <ui-card [padded]="false" class="overflow-hidden">
            <div class="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
              <h2 class="text-base font-semibold text-foreground">Verification</h2>
              <ui-badge tone="blue">RUNNING</ui-badge>
            </div>
            <div class="space-y-4 px-5 pb-5">
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <ui-metric [value]="view.passed" label="passed" />
                <ui-metric [value]="view.failed" label="failed" />
                <ui-metric [value]="view.total" label="total" />
                <ui-metric [value]="view.coverage + '%'" label="coverage" />
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  <span>Verification progress</span>
                  <span class="font-mono text-foreground">{{ view.progress }}%</span>
                </div>
                <ui-progress
                  [value]="view.progress"
                  tone="violet"
                  label="Verification progress"
                />
              </div>

              <pre
                class="arena-code whitespace-pre-wrap break-words"
                aria-label="Verification log"
              >{{ logText }}</pre>
            </div>
          </ui-card>

          <ui-notice tone="warning">
            Similarity flag: for jury review. This does not reject the submission.
          </ui-notice>
        </div>

        <div class="space-y-4">
          <ui-card [padded]="false" class="overflow-hidden">
            <div class="px-5 pb-1 pt-4">
              <h2 class="text-base font-semibold text-foreground">Submission</h2>
            </div>
            <dl class="space-y-3 px-5 pb-4 pt-2 text-sm">
              <div>
                <dt class="text-xs text-muted-foreground">Challenge</dt>
                <dd class="mt-0.5">
                  <a
                    [routerLink]="['/challenges', view.challengeId]"
                    class="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {{ view.challenge }}
                  </a>
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-foreground">Status</dt>
                <dd class="mt-1">
                  <ui-badge tone="blue">{{ view.status }}</ui-badge>
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-foreground">Reference</dt>
                <dd class="mt-0.5 font-mono text-xs break-all text-foreground">
                  {{ submissionId() }}
                </dd>
              </div>
            </dl>
          </ui-card>

          <ui-card>
            <h2 class="mb-4 text-base font-semibold text-foreground">Activity</h2>
            <ui-timeline [items]="view.timeline" />
          </ui-card>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubmissionDetailComponent {
  private readonly route = inject(ActivatedRoute);

  readonly submissionId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? 'sub-1')),
    { initialValue: 'sub-1' },
  );

  readonly detail = SUBMISSION_DETAIL;
  readonly detailViews = [SUBMISSION_DETAIL];
  readonly repoLabel = SUBMISSION_DETAIL.repoUrl.replace(/^https?:\/\//, '');
  readonly logText = SUBMISSION_DETAIL.log.join('\n');
  readonly refreshKey = signal(0);

  refresh(): void {
    this.refreshKey.update((value) => value + 1);
  }
}
