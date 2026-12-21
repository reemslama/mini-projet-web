import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { PROFILE } from '@/core/data/arena-fixtures';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiButtonComponent,
  UiCardComponent,
  UiInputComponent,
  UiMetricComponent,
  UiNoticeComponent,
} from '@/shared/ui/kit';

@Component({
  selector: 'app-profile',
  imports: [
    ReactiveFormsModule,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonComponent,
    UiCardComponent,
    UiInputComponent,
    UiMetricComponent,
    UiNoticeComponent,
  ],
  template: `
    <div class="space-y-4">
      <header>
        <h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Your profile
        </h1>
        <p class="mt-1 text-sm text-muted-foreground">Manage how other builders see you.</p>
      </header>

      <div class="grid gap-4 lg:grid-cols-2 lg:items-start">
        <ui-card>
          <div class="flex flex-col items-start gap-4 sm:flex-row">
            <ui-avatar [initials]="profile.initials" size="xl" />
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-lg font-semibold text-foreground">{{ savedName() }}</h2>
                <ui-badge tone="violet">{{ profile.role }}</ui-badge>
              </div>
              <p class="mt-1 text-sm text-muted-foreground">{{ savedBio() }}</p>
            </div>
          </div>
          <div class="mt-4 grid grid-cols-3 gap-2">
            <ui-metric value="03" label="Wins" />
            <ui-metric value="26" label="Evaluations" />
            <ui-metric value="842" label="Reputation" tone="primary" />
          </div>
        </ui-card>

        <ui-card>
          <h2 class="text-base font-semibold text-foreground">Account</h2>
          <form class="mt-4 space-y-4" [formGroup]="form" (ngSubmit)="save()" novalidate>
            <ui-input
              label="Display name"
              formControlName="displayName"
              [error]="nameError()"
              [required]="true"
            />

            <ui-input
              label="Email"
              type="email"
              formControlName="email"
              hint="Managed by Keycloak."
            />

            <div class="flex flex-col gap-1.5">
              <label for="profile-bio" class="text-xs font-medium text-foreground">Bio</label>
              <textarea
                id="profile-bio"
                formControlName="bio"
                rows="3"
                class="min-h-[84px] w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-outline"
              ></textarea>
              @if (bioError()) {
                <p class="text-xs text-error-text" role="alert">{{ bioError() }}</p>
              } @else {
                <p class="text-xs text-muted-foreground">Shown on your builder profile.</p>
              }
            </div>

            @if (saved()) {
              <ui-notice tone="success">Profile saved.</ui-notice>
            }

            <div class="pt-1">
              <button uiButton variant="primary" type="submit">Save changes</button>
            </div>
          </form>
        </ui-card>
      </div>

      <ui-card [padded]="false" class="overflow-hidden">
        <div class="px-5 pb-1 pt-4">
          <h2 class="text-base font-semibold text-foreground">Earned badges</h2>
        </div>
        <div class="grid grid-cols-2 gap-2.5 px-5 pb-5 pt-2 sm:grid-cols-4">
          @for (badge of profile.badges; track badge.label) {
            <div
              [class]="
                badge.locked
                  ? 'flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-surface-dim p-3 text-center'
                  : 'flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-card p-3 text-center'
              "
            >
              @if (badge.locked) {
                <ui-badge tone="neutral">Locked</ui-badge>
                <p class="text-xs text-muted-foreground">{{ badge.meta }}</p>
              } @else {
                <strong class="text-xs font-semibold text-foreground">{{ badge.label }}</strong>
                <p class="text-xs text-muted-foreground">{{ badge.meta }}</p>
              }
            </div>
          }
        </div>
      </ui-card>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly profile = PROFILE;
  readonly saved = signal(false);
  readonly savedName = signal<string>(PROFILE.name);
  readonly savedBio = signal<string>(PROFILE.bio);

  readonly form = new FormGroup({
    displayName: new FormControl<string>(PROFILE.name, {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(80)],
    }),
    email: new FormControl({ value: PROFILE.email, disabled: true }, { nonNullable: true }),
    bio: new FormControl<string>(PROFILE.bio, {
      nonNullable: true,
      validators: [Validators.maxLength(280)],
    }),
  });

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.saved.set(false));
  }

  nameError(): string | null {
    const control = this.form.controls.displayName;
    if (!control.touched && !control.dirty) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Display name is required.';
    }
    if (control.hasError('maxlength')) {
      return 'Keep the display name under 80 characters.';
    }
    return null;
  }

  bioError(): string | null {
    const control = this.form.controls.bio;
    if (!control.touched && !control.dirty) {
      return null;
    }
    return control.hasError('maxlength') ? 'Keep the bio under 280 characters.' : null;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const nextName = value.displayName.trim();
    if (!nextName) {
      this.form.controls.displayName.setValue('');
      this.form.controls.displayName.markAsTouched();
      return;
    }
    this.savedName.set(nextName);
    this.savedBio.set(value.bio.trim());
    this.saved.set(true);
  }
}
