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

import { ParticipantsApi, type Team } from '@/api-clients/ms2-participants';
import type { ApiError, ViewState } from '@/core/models/arena.models';
import { ZardSonnerService } from '@/shared/components/sonner';
import { ZardButtonComponent } from '@/shared/components/button';
import { ZardCardComponent } from '@/shared/components/card';
import { ZardInputComponent } from '@/shared/components/input';
import {
  AppEmptyStateComponent,
  AppErrorStateComponent,
  AppPageHeaderComponent,
} from '@/shared/ui';

@Component({
  selector: 'app-developer-teams',
  imports: [
    ReactiveFormsModule,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    AppEmptyStateComponent,
    AppErrorStateComponent,
    AppPageHeaderComponent,
  ],
  template: `
    <app-page-header
      title="Teams"
      description="Create a team and review team details."
    />

    <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section>
        <z-card class="p-5">
          <h2 class="text-lg font-semibold text-foreground">Create team</h2>
          <p class="mt-1 text-sm text-muted-foreground">
            Create a team for challenge registration.
          </p>

          <form class="mt-5 space-y-4" [formGroup]="form" (ngSubmit)="createTeam()">
            <div class="space-y-2">
              <label class="text-sm font-medium text-foreground" for="teamName">Team name</label>
              <input
                z-input
                id="teamName"
                type="text"
                formControlName="name"
                placeholder="Team name"
                class="w-full"
              />
              @if (form.controls.name.touched && form.controls.name.hasError('required')) {
                <p class="text-xs text-destructive">Team name is required.</p>
              }
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium text-foreground" for="ownerId">Owner ID</label>
              <input
                z-input
                id="ownerId"
                type="text"
                formControlName="ownerId"
                placeholder="Developer UUID"
                class="w-full"
              />
              <p class="text-xs text-muted-foreground">
                developerId of the team owner.
              </p>
              @if (form.controls.ownerId.touched && form.controls.ownerId.hasError('required')) {
                <p class="text-xs text-destructive">Owner ID is required.</p>
              }
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium text-foreground" for="memberIds">
                Member IDs
              </label>
              <input
                z-input
                id="memberIds"
                type="text"
                formControlName="memberIds"
                placeholder="uuid-1, uuid-2"
                class="w-full"
              />
              <p class="text-xs text-muted-foreground">
                Comma-separated developer UUIDs.
              </p>
            </div>

            <button
              z-button
              type="submit"
              [zDisabled]="creating()"
              [zLoading]="creating()"
            >
              Create team
            </button>
          </form>

          @if (createdTeamId()) {
            <div class="mt-5 rounded-md border border-border bg-muted/30 p-4">
              <p class="text-sm text-foreground">
                Team created.
              </p>
              <p class="mt-1 font-mono text-xs text-muted-foreground">
                {{ createdTeamId() }}
              </p>
            </div>
          }
        </z-card>
      </section>

      <section class="space-y-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-semibold text-foreground">Team detail</h2>
            <p class="text-sm text-muted-foreground">
              Load a team by id query parameter.
            </p>
          </div>
          @if (teamId()) {
            <button z-button zType="outline" type="button" (click)="loadTeam()">
              Refresh
            </button>
          }
        </div>

        @if (!teamId()) {
          <z-card class="p-5">
            <p class="text-sm text-muted-foreground">
              Provide an <span class="font-medium text-foreground">id</span> query parameter
              to load a team detail.
            </p>
          </z-card>
        } @else {
          @switch (detailState()) {
            @case ('loading') {
              <z-card class="p-5">
                <p class="text-sm text-muted-foreground" aria-live="polite">
                  Loading team...
                </p>
              </z-card>
            }
            @case ('error') {
              <app-error-state
                [message]="detailError()?.message ?? 'Unable to load team.'"
                (retry)="loadTeam()"
              />
            }
            @case ('empty') {
              <app-empty-state
                title="Team not found"
                description="No team data was returned for this id."
              />
            }
            @case ('success') {
              @if (team(); as currentTeam) {
                <z-card class="p-5">
                  <dl class="space-y-4 text-sm">
                    <div>
                      <dt class="text-muted-foreground">Team ID</dt>
                      <dd class="mt-1 font-mono text-xs text-foreground">{{ currentTeam.id }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Name</dt>
                      <dd class="mt-1 text-foreground">{{ currentTeam.name }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Owner ID</dt>
                      <dd class="mt-1 font-mono text-xs text-foreground">{{ currentTeam.ownerId }}</dd>
                    </div>
                    <div>
                      <dt class="text-muted-foreground">Members</dt>
                      <dd class="mt-1 text-foreground">
                        @if (currentTeam.memberIds?.length) {
                          <ul class="space-y-1">
                            @for (memberId of currentTeam.memberIds; track memberId) {
                              <li class="font-mono text-xs text-muted-foreground">{{ memberId }}</li>
                            }
                          </ul>
                        } @else {
                          <span class="text-muted-foreground">No members listed.</span>
                        }
                      </dd>
                    </div>
                  </dl>
                </z-card>
              }
            }
          }
        }
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly participantsApi = inject(ParticipantsApi);
  private readonly sonner = inject(ZardSonnerService);

  readonly teamId = signal<string | null>(null);
  readonly team = signal<Team | null>(null);
  readonly detailState = signal<ViewState>('loading');
  readonly detailError = signal<ApiError | null>(null);
  readonly creating = signal(false);
  readonly createdTeamId = signal<string | null>(null);

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    ownerId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    memberIds: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('id');
      this.teamId.set(id);
      if (id) {
        this.loadTeam(id);
      } else {
        this.team.set(null);
        this.detailError.set(null);
        this.detailState.set('loading');
      }
    });
  }

  loadTeam(id = this.teamId()): void {
    if (!id) {
      return;
    }
    this.detailState.set('loading');
    this.detailError.set(null);

    this.participantsApi
      .getTeam(id)
      .pipe(
        catchError((err: unknown) => {
          this.detailError.set(this.toApiError(err, 'Unable to load team.'));
          this.detailState.set('error');
          return of(null);
        }),
      )
      .subscribe((result) => {
        if (result === null) {
          return;
        }
        this.team.set(result);
        this.detailState.set(result ? 'success' : 'empty');
      });
  }

  createTeam(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const memberIds = raw.memberIds
      .split(',')
      .map((value) => value.trim())
      .filter((value) => value.length > 0);

    this.creating.set(true);
    this.createdTeamId.set(null);

    this.participantsApi
      .createTeam({
        name: raw.name.trim(),
        ownerId: raw.ownerId.trim(),
        memberIds,
      })
      .pipe(
        finalize(() => this.creating.set(false)),
        catchError((err: unknown) => {
          const apiError = this.toApiError(err, 'Unable to create team.');
          this.sonner.error(apiError.message);
          return of(null);
        }),
      )
      .subscribe((result) => {
        if (result === null) {
          return;
        }
        this.createdTeamId.set(result.id ?? null);
        this.sonner.success('Team created.');
        this.form.reset({ name: '', ownerId: '', memberIds: '' });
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
