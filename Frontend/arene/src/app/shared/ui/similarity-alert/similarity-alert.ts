import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { SimilarityReport } from '@/api-clients/ms5-verification';
import { ZardAlertComponent } from '@/shared/components/alert';

@Component({
  selector: 'app-similarity-alert',
  standalone: true,
  imports: [ZardAlertComponent],
  template: `
    <div class="flex flex-col gap-2">
      <z-alert
        [zTitle]="'Similarity review'"
        [zDescription]="'For jury review. This does not reject the submission.'"
      />

      @let max = report().maxSimilarity;
      @if (max !== undefined && max !== null) {
        <div class="arena-surface flex items-center justify-between px-3 py-2 text-xs">
          <span class="text-muted-foreground">Max similarity</span>
          <span class="arena-mono font-medium">{{ (max * 100).toFixed(0) }}%</span>
        </div>
      }

      @let matches = report().matches;
      @if (matches?.length) {
        <div class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-muted-foreground">Matches</span>
          @for (match of matches ?? []; track $index) {
            <div class="flex items-center justify-between gap-3 text-xs">
              @if (match.otherSubmissionId) {
                <span class="arena-mono truncate" [title]="match.otherSubmissionId">{{
                  match.otherSubmissionId
                }}</span>
              } @else {
                <span class="text-muted-foreground">Submission unavailable</span>
              }
              @let similarity = match.similarity;
              @if (similarity !== undefined && similarity !== null) {
                <span class="arena-mono shrink-0">{{ (similarity * 100).toFixed(0) }}%</span>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimilarityAlertComponent {
  readonly report = input.required<SimilarityReport>();
}
