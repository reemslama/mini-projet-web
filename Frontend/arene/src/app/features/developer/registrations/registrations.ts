import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';

import {
  ParticipantsApi,
  type Application,
} from '@/api-clients/ms2-participants';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardSonnerService } from '@/shared/components/sonner';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardCardComponent } from '@/shared/components/card';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardNativeSelectDirective } from '@/shared/components/native-select';
import {
  AppEmptyStateComponent,
  AppErrorStateComponent,
  AppPageHeaderComponent,
  AppStatusBadgeComponent,
} from '@/shared/ui';

type ApplicantType = 'DEVELOPER' | 'TEAM';

@Component({
  selector: 'app-developer-registrations',
  imports: [
    ReactiveFormsModule,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    ZardNativeSelectDirective,
    AppEmptyStateComponent,
    AppErrorStateComponent,
    AppPageHeaderComponent,
    AppStatusBadgeComponent,
  ],
  template: `
    <app-page-header
      title="Registrations"
      description="Register for a challenge as a developer or as a team."
    />

    <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-semibold text-foreground">Applications</h2>
            <p class="text-sm text-muted-foreground">
              Applications for the selected challenge.
            </p>
          </div>
          @if (challengeId()) {
            <button z-button zType="outline" type="button" (click)="loadApplications()">
              Refresh
            </button>
          }
        </div>

        @if (!challengeId()) {
          <z-card class="p-5">
            <p class="text-sm text-muted-foreground">
              Provide a <span class="font-medium text-foreground">challengeId</span> query
              parameter to load and submit registrations for a specific challenge.
            </p>
          </z-card>
        } @else {
          @switch (state()) {
            @case ('loading') {
              <z-card class="p-5">
                <p class="text-sm text-muted-foreground" aria-live="polite">
                  Loading applications...
                </p>
              </z-card>
            }
            @case ('error') {
              <app-error-state
                [message]="error()?.message ?? 'Unable to load applications.'"
                (retry)="loadApplications()"
              />
            }
            @case ('empty') {
              <app-empty-state
                title="No applications yet"
                description="No registrations were found for this challenge."
              />
            }
            @case ('success') {
              <div class="overflow-x-auto rounded-lg border border-border">
                <table class="min-w-full text-left text-sm">
                  <thead class="bg-muted/40 text-muted-foreground">
                    <tr>
                      <th class="px-4 py-3 font-medium">Application</th>
                      <th class="px-4 py-3 font-medium">Applicant</th>
                      <th class="px-4 py-3 font-medium">Type</th>
                      <th class="px-4 py-3 font-medium">Status</th>
                      <th class="px-4 py-3 font-medium">Registered at</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (application of applications(); track application.id ?? $index) {
                      <tr class="border-t border-border">
                        <td class="px-4 py-3 font-mono text-xs text-foreground">
                          {{ application.id ?? 'Pending id' }}
                        </td>
                        <td class="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {{ application.applicantId }}
                        </td>
                        <td class="px-4 py-3 text-muted-foreground">
                          {{ application.applicantType }}
                        </td>
                        <td class="px-4 py-3">
                          <app-status-badge
                            kind="application"
                            [value]="application.status ?? 'PENDING'"
                          />
                        </td>
                        <td class="px-4 py-3 text-muted-foreground">
                          {{ application.registeredAt ?? 'Unknown' }}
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

      <section>
        <z-card class="p-5">
          <h2 class="text-lg font-semibold text-foreground">Register</h2>
          <p class="mt-1 text-sm text-muted-foreground">
            Submit an application for the selected challenge.
          </p>

          <form class="mt-5 space-y-4" [formGroup]="form" (ngSubmit)="submit()">
            <div class="space-y-2">
              <label class="text-sm font-medium text-foreground" for="applicantType">
                Applicant type
              </label>
              <select
                z-native-select
                id="applicantType"
                formControlName="applicantType"
                class="w-full"
              >
                <option value="DEVELOPER">Developer</option>
                <option value="TEAM">Team</option>
              </select>
              @if (form.controls.applicantType.touched && form.controls.applicantType.invalid) {
                <p class="text-xs text-destructive">Applicant type is required.</p>
              }
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium text-foreground" for="applicantId">
                Applicant ID
              </label>
              <input
                z-input
                id="applicantId"
                type="text"
                formControlName="applicantId"
                placeholder="UUID of the developer or team"
                class="w-full"
              />
              <p class="text-xs text-muted-foreground">
                UUID of your developer or team profile; the contracts do not expose a lookup by
                Keycloak id.
              </p>
              @if (form.controls.applicantId.touched && form.controls.applicantId.hasError('required')) {
                <p class="text-xs text-destructive">Applicant ID is required.</p>
              }
            </div>

            @if (!challengeId()) {
              <p class="text-xs text-destructive">
                A challengeId query parameter is required before registering.
              </p>
            }

            <button
              z-button
              type="submit"
              [zDisabled]="submitting() || !challengeId()"
              [zLoading]="submitting()"
            >
              Register
            </button>
          </form>
        </z-card>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistrationsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly participantsApi = inject(ParticipantsApi);
  private readonly sonner = inject(ZardSonnerService);

  readonly challengeId = signal<string | null>(null);
  readonly applications = signal<Application[]>([]);
  readonly state = signal<ViewState>('loading');
  readonly error = signal<ApiError | null>(null);
  readonly submitting = signal(false);

  readonly form = new FormGroup({
    applicantType: new FormControl<ApplicantType>('DEVELOPER', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    applicantId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const challengeId = params.get('challengeId');
      this.challengeId.set(challengeId);
      if (challengeId) {
        this.loadApplications(challengeId);
      } else {
        this.applications.set([]);
        this.error.set(null);
        this.state.set('loading');
      }
    });
  }

  loadApplications(challengeId = this.challengeId()): void {
    if (!challengeId) {
      return;
    }

    this.state.set('loading');
    this.error.set(null);

    this.participantsApi
      .listApplications(challengeId)
      .pipe(
        catchError((err: unknown) => {
          this.error.set(this.toApiError(err, 'Unable to load applications.'));
          this.state.set('error');
          return of(null);
        }),
      )
      .subscribe((result) => {
        if (result === null) {
          return;
        }
        this.applications.set(result);
        this.state.set(result.length === 0 ? 'empty' : 'success');
      });
  }

  submit(): void {
    const challengeId = this.challengeId();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!challengeId) {
      return;
    }

    const raw = this.form.getRawValue();
    this.submitting.set(true);

    this.participantsApi
      .apply(challengeId, {
        applicantType: raw.applicantType,
        applicantId: raw.applicantId.trim(),
      })
      .pipe(
        finalize(() => this.submitting.set(false)),
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, 'Unable to register for this challenge.');
          this.sonner.error(apiError.message);
          return of(null);
        }),
      )
      .subscribe((result) => {
        if (result === null) {
          return;
        }
        this.sonner.success('Registration submitted.');
        this.form.controls.applicantId.reset('');
        this.loadApplications(challengeId);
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
