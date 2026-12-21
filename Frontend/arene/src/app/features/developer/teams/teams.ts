import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { CHALLENGES, INVITATIONS, PROFILE, TEAMS } from '@/core/data/arena-fixtures';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiInputComponent,
  UiNoticeComponent,
  type UiNoticeTone,
  type UiTone,
} from '@/shared/ui/kit';

interface TeamRow {
  readonly name: string;
  readonly role: 'Owner' | 'Member';
  readonly roleTone: UiTone;
  readonly members: number;
  readonly challenge?: string;
  readonly avatars: readonly string[];
}

interface InvitationRow {
  readonly team: string;
  readonly invitedBy: string;
  readonly date: string;
}

interface NoticeState {
  readonly tone: UiNoticeTone;
  readonly message: string;
}

@Component({
  selector: 'app-developer-teams',
  imports: [
    ReactiveFormsModule,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiInputComponent,
    UiNoticeComponent,
  ],
  template: `
    <div class="space-y-4">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            My teams
          </h1>
          <p class="mt-1 text-sm text-muted-foreground">
            Build and compete with other developers.
          </p>
        </div>
        <button
          uiButton
          variant="primary"
          type="button"
          class="self-start"
          aria-controls="create-team-form"
          [attr.aria-expanded]="creating()"
          (click)="toggleCreate()"
        >
          Create team
        </button>
      </header>

      @if (notice(); as current) {
        <ui-notice [tone]="current.tone">{{ current.message }}</ui-notice>
      }

      @if (creating()) {
        <ui-card id="create-team-form">
          <h2 class="text-base font-semibold text-foreground">Create team</h2>
          <form class="mt-4 space-y-4" [formGroup]="form" (ngSubmit)="createTeam()" novalidate>
            <div class="grid gap-4 sm:grid-cols-2">
              <ui-input
                label="Team name"
                formControlName="name"
                [error]="nameError()"
                [required]="true"
              />

              <div class="flex flex-col gap-1.5">
                <label for="team-challenge" class="text-xs font-medium text-foreground">
                  Challenge
                </label>
                <select
                  id="team-challenge"
                  formControlName="challenge"
                  class="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-colors focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
                >
                  @for (challenge of challenges; track challenge.id) {
                    <option [value]="challenge.title">{{ challenge.title }}</option>
                  }
                </select>
                <p class="text-xs text-muted-foreground">
                  The challenge this team is being formed for.
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button uiButton variant="primary" type="submit">Create team</button>
              <button uiButton variant="secondary" type="button" (click)="closeCreate()">
                Cancel
              </button>
            </div>
          </form>
        </ui-card>
      }

      <div class="grid gap-4 md:grid-cols-2">
        @for (team of teams(); track team.name) {
          <ui-card>
            <div class="flex items-start justify-between gap-3">
              <h2 class="text-base font-semibold text-foreground">{{ team.name }}</h2>
              <ui-badge [tone]="team.roleTone">{{ team.role }}</ui-badge>
            </div>
            <p class="mt-1 text-xs text-muted-foreground">{{ teamMeta(team) }}</p>
            <div class="mt-3 flex flex-wrap items-center gap-1.5">
              @for (avatar of team.avatars; track $index) {
                @if (avatar.startsWith('+')) {
                  <ui-badge tone="neutral">{{ avatar }}</ui-badge>
                } @else {
                  <ui-avatar [initials]="avatar" size="sm" />
                }
              }
            </div>
          </ui-card>
        }
      </div>

      <ui-card [padded]="false" class="overflow-hidden">
        <div class="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <h2 class="text-base font-semibold text-foreground">Pending invitations</h2>
          <span class="text-xs text-muted-foreground">{{ invitations().length }} pending</span>
        </div>
        <ul class="px-5">
          @for (invitation of invitations(); track invitation.team) {
            <li
              class="flex flex-col gap-2 border-b border-border-subtle py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div class="min-w-0">
                <strong class="block text-sm font-semibold text-foreground">
                  {{ invitation.team }}
                </strong>
                <span class="mt-0.5 block text-xs text-muted-foreground">
                  Invited by {{ invitation.invitedBy }} · {{ invitation.date }}
                </span>
              </div>
              <div class="flex shrink-0 items-center gap-3">
                <button uiButton variant="link" type="button" (click)="accept(invitation)">
                  Accept
                </button>
                <button
                  uiButton
                  variant="ghost"
                  size="sm"
                  type="button"
                  (click)="decline(invitation)"
                >
                  Decline
                </button>
              </div>
            </li>
          } @empty {
            <li class="py-4 text-sm text-muted-foreground">No pending invitations.</li>
          }
        </ul>
      </ui-card>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamsComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly challenges = CHALLENGES;
  readonly creating = signal(false);
  readonly notice = signal<NoticeState | null>(null);

  readonly teams = signal<TeamRow[]>(
    TEAMS.map((team) => ({ ...team, avatars: [...team.avatars] })),
  );
  readonly invitations = signal<InvitationRow[]>(
    INVITATIONS.map((invitation) => ({ ...invitation })),
  );

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(60)],
    }),
    challenge: new FormControl(CHALLENGES[0]!.title, {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.notice()) {
          this.notice.set(null);
        }
      });
  }

  teamMeta(team: TeamRow): string {
    const members = `${team.members} ${team.members === 1 ? 'member' : 'members'}`;
    return team.challenge ? `${members} · ${team.challenge}` : members;
  }

  toggleCreate(): void {
    this.creating.update((value) => !value);
  }

  closeCreate(): void {
    this.creating.set(false);
  }

  nameError(): string | null {
    const control = this.form.controls.name;
    if (!control.touched && !control.dirty) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Team name is required.';
    }
    if (control.hasError('maxlength')) {
      return 'Keep the team name under 60 characters.';
    }
    return null;
  }

  createTeam(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const name = raw.name.trim();
    if (!name) {
      this.form.controls.name.setValue('');
      this.form.controls.name.markAsTouched();
      return;
    }

    this.teams.update((list) => [
      ...list,
      {
        name,
        role: 'Owner',
        roleTone: 'violet',
        members: 1,
        challenge: raw.challenge,
        avatars: [PROFILE.initials],
      },
    ]);
    this.form.controls.name.setValue('');
    this.form.controls.challenge.setValue(CHALLENGES[0]!.title);
    this.creating.set(false);
    this.notice.set({ tone: 'success', message: 'Team created.' });
  }

  accept(invitation: InvitationRow): void {
    this.invitations.update((list) => list.filter((item) => item.team !== invitation.team));
    this.teams.update((list) => [
      ...list,
      {
        name: invitation.team,
        role: 'Member',
        roleTone: 'pink',
        members: 1,
        avatars: [PROFILE.initials],
      },
    ]);
    this.notice.set({ tone: 'success', message: 'Invitation accepted.' });
  }

  decline(invitation: InvitationRow): void {
    this.invitations.update((list) => list.filter((item) => item.team !== invitation.team));
    this.notice.set({ tone: 'neutral', message: 'Invitation declined.' });
  }
}
