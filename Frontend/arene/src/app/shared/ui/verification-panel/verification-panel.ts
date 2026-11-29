import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import type { Verdict } from '@/api-clients/ms3-submissions';
import type { SimilarityReport, Verification } from '@/api-clients/ms5-verification';
import type { ViewState } from '@/core/models/arena.models';
import { ZardAlertComponent } from '@/shared/components/alert';
import { ZardButtonComponent } from '@/shared/components/button';
import {
  ZardCardComponent,
  ZardCardContentComponent,
  ZardCardHeaderComponent,
  ZardCardTitleComponent,
} from '@/shared/components/card';
import { ZardProgressComponent } from '@/shared/components/progress';
import { ZardSkeletonComponent } from '@/shared/components/skeleton';

import { EmptyStateComponent } from '../empty-state/empty-state';
import { ErrorStateComponent } from '../error-state/error-state';
import { LogViewerComponent } from '../log-viewer/log-viewer';
import { SimilarityAlertComponent } from '../similarity-alert/similarity-alert';
import { StatusBadgeComponent } from '../status-badge/status-badge';

@Component({
  selector: 'app-verification-panel',
  standalone: true,
  imports: [
    ZardAlertComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardCardContentComponent,
    ZardCardHeaderComponent,
    ZardCardTitleComponent,
    ZardProgressComponent,
    ZardSkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LogViewerComponent,
    SimilarityAlertComponent,
    StatusBadgeComponent,
  ],
  template: `
    <z-card class="h-full">
      <z-card-header class="flex items-center justify-between gap-3">
        <div>
          <z-card-title zTitle="Verification" />
          @let status = verification()?.status;
          @if (status) {
            <div class="mt-1">
              <app-status-badge kind="verification" [value]="status" />
            </div>
          }
        </div>
        <button z-button zType="outline" zSize="sm" type="button" (click)="refresh.emit()">
          Refresh
        </button>
      </z-card-header>

      <z-card-content>
        @switch (state()) {
          @case ('loading') {
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Loading verification">
              @for (tile of [1, 2, 3, 4, 5, 6]; track tile) {
                <z-skeleton class="h-16 w-full" />
              }
            </div>
          }
          @case ('error') {
            <app-error-state
              [error]="null"
              title="Could not load verification"
              (retry)="refresh.emit()"
            />
          }
          @case ('empty') {
            <app-empty-state
              title="No verification yet"
              message="Verification results will appear here once the analysis is available."
            />
          }
          @case ('success') {
            <div class="flex flex-col gap-5">
              @if (verdictResult(); as result) {
                <div class="flex items-center gap-2">
                  <span class="text-xs text-muted-foreground">Verdict</span>
                  <app-status-badge kind="verdict" [value]="result" size="md" />
                </div>
              } @else if (verification()?.status === 'COMPLETED') {
                <z-alert
                  zTitle="Result unavailable"
                  zDescription="Verification finished without a verdict."
                />
              }

              @let panelMetrics = metrics();
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
                @if (panelMetrics.passed !== null) {
                  <div class="arena-surface px-3 py-2">
                    <div class="text-xs text-muted-foreground">Passed</div>
                    <div class="arena-mono text-lg font-semibold">{{ panelMetrics.passed }}</div>
                  </div>
                }
                @if (panelMetrics.failed !== null) {
                  <div class="arena-surface px-3 py-2">
                    <div class="text-xs text-muted-foreground">Failed</div>
                    <div class="arena-mono text-lg font-semibold">{{ panelMetrics.failed }}</div>
                  </div>
                }
                @if (panelMetrics.total !== null) {
                  <div class="arena-surface px-3 py-2">
                    <div class="text-xs text-muted-foreground">Total</div>
                    <div class="arena-mono text-lg font-semibold">{{ panelMetrics.total }}</div>
                  </div>
                }
                @if (panelMetrics.coverage !== null) {
                  <div class="arena-surface px-3 py-2">
                    <div class="text-xs text-muted-foreground">Coverage</div>
                    <div class="arena-mono text-lg font-semibold">{{ panelMetrics.coverage }}</div>
                  </div>
                }
                @if (panelMetrics.durationMs !== null) {
                  <div class="arena-surface px-3 py-2">
                    <div class="text-xs text-muted-foreground">Duration</div>
                    <div class="arena-mono text-lg font-semibold">
                      {{ panelMetrics.durationMs }} ms
                    </div>
                  </div>
                }
              </div>

              @if (
                panelMetrics.passed !== null &&
                panelMetrics.total !== null &&
                panelMetrics.total > 0
              ) {
                <div class="flex flex-col gap-2">
                  <div class="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Passed checks</span>
                    <span class="arena-mono"
                      >{{ panelMetrics.passed }}/{{ panelMetrics.total }}</span
                    >
                  </div>
                  <z-progress [value]="progressValue()" />
                </div>
              }

              @if (similarity(); as report) {
                <app-similarity-alert [report]="report" />
              }

              <section class="flex flex-col gap-3">
                <div class="flex items-center justify-between gap-3">
                  <h3 class="font-heading text-sm font-medium">Execution logs</h3>
                  <button
                    z-button
                    zType="outline"
                    zSize="sm"
                    type="button"
                    [zLoading]="logState() === 'loading'"
                    (click)="loadLogs.emit()"
                  >
                    Load logs
                  </button>
                </div>

                @switch (logState()) {
                  @case ('loading') {
                    <z-skeleton class="h-24 w-full" />
                  }
                  @case ('error') {
                    <app-error-state
                      [error]="null"
                      title="Could not load logs"
                      (retry)="loadLogs.emit()"
                    />
                  }
                  @case ('empty') {
                    <p class="py-4 text-center text-xs text-muted-foreground">No logs available.</p>
                  }
                  @case ('success') {
                    <app-log-viewer [text]="logs() ?? ''" />
                  }
                }
              </section>
            </div>
          }
        }
      </z-card-content>
    </z-card>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerificationPanelComponent {
  readonly verification = input<Verification | null>(null);
  readonly verdict = input<Verdict | null>(null);
  readonly similarity = input<SimilarityReport | null>(null);
  readonly state = input<ViewState>('loading');
  readonly logs = input<string | null>(null);
  readonly logState = input<ViewState>('empty');

  readonly refresh = output<void>();
  readonly loadLogs = output<void>();

  protected readonly verdictResult = computed(() => {
    if (this.verification()?.status !== 'COMPLETED') {
      return null;
    }
    return this.verdict()?.result ?? null;
  });

  protected readonly metrics = computed(() => {
    const verification = this.verification();
    const verdict = this.verdict();
    return {
      passed: verification?.passed ?? verdict?.passed ?? null,
      failed: verification?.failed ?? verdict?.failed ?? null,
      total: verification?.total ?? verdict?.total ?? null,
      coverage: verification?.coverage ?? verdict?.coverage ?? null,
      durationMs: verification?.durationMs ?? null,
    };
  });

  protected readonly progressValue = computed(() => {
    const { passed, total } = this.metrics();
    if (passed === null || total === null || total <= 0) {
      return 0;
    }
    return Math.min(100, (passed / total) * 100);
  });
}
