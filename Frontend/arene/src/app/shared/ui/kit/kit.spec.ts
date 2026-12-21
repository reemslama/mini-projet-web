import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import {
  UiBadgeComponent,
  UiButtonComponent,
  UiCheckboxComponent,
  UiDialogComponent,
  UiInputComponent,
  UiProgressComponent,
  UiTabsComponent,
  UiTone,
  type UiTab,
} from './index';

@Component({
  selector: 'test-button-host',
  imports: [UiButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button uiButton variant="danger" type="button">Delete</button>
    <a uiButton variant="secondary" size="lg" href="/cancel">Cancel</a>
    <button uiButton variant="link" size="icon" type="button">Withdraw</button>
    <button uiButton type="button">Default</button>
  `,
})
class ButtonHostComponent {}

@Component({
  selector: 'test-badge-host',
  imports: [UiBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (tone of tones; track tone) {
      <ui-badge [tone]="tone">{{ tone }}</ui-badge>
    }
  `,
})
class BadgeHostComponent {
  readonly tones: readonly UiTone[] = [
    'violet',
    'pink',
    'amber',
    'green',
    'blue',
    'red',
    'neutral',
  ];
}

@Component({
  selector: 'test-input-host',
  imports: [ReactiveFormsModule, UiInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-input
      label="Repository URL"
      [formControl]="control"
      [error]="error()"
      hint="Use a public repository."
      inputId="repo-url"
      [required]="true"
    />
  `,
})
class InputHostComponent {
  readonly control = new FormControl('', { nonNullable: true });
  readonly error = signal<string | null>(null);
}

@Component({
  selector: 'test-checkbox-host',
  imports: [ReactiveFormsModule, UiCheckboxComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-checkbox
      label="I understand the commit SHA is frozen."
      [formControl]="control"
      [error]="error()"
      hint="Required before submitting."
      inputId="ack"
    />
  `,
})
class CheckboxHostComponent {
  readonly control = new FormControl(false, { nonNullable: true });
  readonly error = signal<string | null>(null);
}

@Component({
  selector: 'test-tabs-host',
  imports: [UiTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-tabs
    [tabs]="tabs"
    [active]="active()"
    (activeChange)="active.set($event)"
    ariaLabel="Challenge sections"
  />`,
})
class TabsHostComponent {
  readonly tabs: readonly UiTab[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'requirements', label: 'Requirements' },
    { id: 'prizes', label: 'Prizes' },
  ];
  readonly active = signal('overview');
}

describe('UiButtonComponent', () => {
  it('applies variant and size token classes on native button and anchor hosts', () => {
    const fixture = TestBed.createComponent(ButtonHostComponent);
    fixture.detectChanges();
    const [danger, secondary, link, primary] = Array.from(
      fixture.nativeElement.querySelectorAll('button, a'),
    ) as HTMLElement[];

    expect(danger!.classList.contains('bg-error')).toBe(true);
    expect(danger!.classList.contains('text-destructive-foreground')).toBe(true);
    expect(danger!.classList.contains('hover:bg-error/90')).toBe(true);
    expect(danger!.classList.contains('h-9')).toBe(true);
    expect(danger!.classList.contains('px-4')).toBe(true);
    expect(danger!.classList.contains('text-sm')).toBe(true);
    expect(danger!.classList.contains('bg-primary')).toBe(false);

    expect(secondary!.classList.contains('border')).toBe(true);
    expect(secondary!.classList.contains('border-border')).toBe(true);
    expect(secondary!.classList.contains('bg-card')).toBe(true);
    expect(secondary!.classList.contains('text-primary')).toBe(true);
    expect(secondary!.classList.contains('h-11')).toBe(true);
    expect(secondary!.classList.contains('px-5')).toBe(true);
    expect(secondary!.classList.contains('text-base')).toBe(true);

    expect(link!.classList.contains('h-auto')).toBe(true);
    expect(link!.classList.contains('p-0')).toBe(true);
    expect(link!.classList.contains('underline-offset-4')).toBe(true);
    expect(link!.classList.contains('text-primary')).toBe(true);
    expect(link!.classList.contains('h-9')).toBe(false);
    expect(link!.classList.contains('size-9')).toBe(false);

    expect(primary!.classList.contains('bg-primary')).toBe(true);
    expect(primary!.classList.contains('text-primary-foreground')).toBe(true);
    expect(primary!.classList.contains('h-9')).toBe(true);

    for (const button of [danger!, secondary!, link!, primary!]) {
      expect(button.classList.contains('inline-flex')).toBe(true);
      expect(button.classList.contains('rounded-lg')).toBe(true);
      expect(button.classList.contains('focus-visible:outline-outline')).toBe(true);
      expect(button.classList.contains('disabled:opacity-50')).toBe(true);
    }
  });
});

describe('UiBadgeComponent', () => {
  it('maps every tone to its token classes and keeps text content', () => {
    const fixture = TestBed.createComponent(BadgeHostComponent);
    fixture.detectChanges();
    const badges = Array.from(fixture.nativeElement.querySelectorAll('ui-badge')) as HTMLElement[];

    const expected: Record<UiTone, string[]> = {
      violet: ['border-primary/20', 'bg-soft', 'text-primary-pressed'],
      pink: ['border-secondary/25', 'bg-secondary/10', 'text-secondary-text'],
      amber: ['border-accent/60', 'bg-accent/15', 'text-warning'],
      green: ['border-success/25', 'bg-success/10', 'text-success'],
      blue: ['border-info/25', 'bg-info/10', 'text-info'],
      red: ['border-error/25', 'bg-error/10', 'text-error-text'],
      neutral: ['border-border', 'bg-surface-dim', 'text-muted-foreground'],
    };

    expect(badges).toHaveLength(7);
    for (const badge of badges) {
      const tone = badge.textContent?.trim() as UiTone;
      expect(badge.getAttribute('role')).toBe('status');
      expect(badge.classList.contains('rounded-full')).toBe(true);
      expect(badge.classList.contains('text-xs')).toBe(true);
      for (const token of expected[tone]) {
        expect(badge.classList.contains(token), `${tone} should include ${token}`).toBe(true);
      }
    }
  });
});

describe('UiInputComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<InputHostComponent>>;

  beforeEach(() => {
    fixture = TestBed.createComponent(InputHostComponent);
    fixture.detectChanges();
  });

  function input(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input') as HTMLInputElement;
  }

  it('associates the label and hint with the input', () => {
    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    const field = input();
    const hint = fixture.nativeElement.querySelector('#repo-url-hint') as HTMLElement;

    expect(label.getAttribute('for')).toBe('repo-url');
    expect(label.textContent).toContain('Repository URL');
    expect(field.id).toBe('repo-url');
    expect(field.required).toBe(true);
    expect(field.getAttribute('aria-invalid')).toBeNull();
    expect(field.getAttribute('aria-describedby')).toBe('repo-url-hint');
    expect(hint.textContent).toContain('Use a public repository.');
  });

  it('writes model values into the native input and propagates user input to the control', () => {
    const host = fixture.componentInstance;
    const field = input();

    host.control.setValue('https://github.com/team/fraud-api');
    fixture.detectChanges();
    expect(field.value).toBe('https://github.com/team/fraud-api');

    field.value = 'https://github.com/team/green-router';
    field.dispatchEvent(new Event('input'));
    expect(host.control.value).toBe('https://github.com/team/green-router');
  });

  it('marks the control touched on blur and respects disabled state', () => {
    const host = fixture.componentInstance;
    const field = input();

    field.dispatchEvent(new Event('blur'));
    expect(host.control.touched).toBe(true);

    host.control.disable();
    fixture.detectChanges();
    expect(field.disabled).toBe(true);
  });

  it('renders an error with role alert and replaces the hint description', () => {
    const host = fixture.componentInstance;
    host.error.set('Enter a public repository URL.');
    fixture.detectChanges();

    const field = input();
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.id).toBe('repo-url-error');
    expect(alert.textContent).toContain('Enter a public repository URL.');
    expect(alert.classList.contains('text-error-text')).toBe(true);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe('repo-url-error');
    expect(field.classList.contains('border-error')).toBe(true);
    expect(fixture.nativeElement.querySelector('#repo-url-hint')).toBeNull();

    host.error.set(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('#repo-url-hint')).toBeTruthy();
    expect(field.getAttribute('aria-invalid')).toBeNull();
  });
});

describe('UiCheckboxComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<CheckboxHostComponent>>;

  beforeEach(() => {
    fixture = TestBed.createComponent(CheckboxHostComponent);
    fixture.detectChanges();
  });

  function checkbox(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;
  }

  it('associates the label and writes model values', () => {
    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    const box = checkbox();
    expect(label.getAttribute('for')).toBe('ack');
    expect(label.textContent).toContain('I understand the commit SHA is frozen.');
    expect(box.id).toBe('ack');

    fixture.componentInstance.control.setValue(true);
    fixture.detectChanges();
    expect(box.checked).toBe(true);
  });

  it('propagates toggles to the control', () => {
    const box = checkbox();
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.control.value).toBe(true);

    box.checked = false;
    box.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.control.value).toBe(false);
  });

  it('renders error text with role alert and aria-invalid', () => {
    fixture.componentInstance.error.set('You must acknowledge this before submitting.');
    fixture.detectChanges();

    const box = checkbox();
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('You must acknowledge this before submitting.');
    expect(alert.id).toBe('ack-error');
    expect(box.getAttribute('aria-invalid')).toBe('true');
    expect(box.getAttribute('aria-describedby')).toBe('ack-error');
  });
});

describe('UiTabsComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<TabsHostComponent>>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TabsHostComponent);
    fixture.detectChanges();
  });

  function buttons(): HTMLButtonElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]'),
    ) as HTMLButtonElement[];
  }

  it('renders tablist semantics and marks the active tab', () => {
    const tablist = fixture.nativeElement.querySelector('[role="tablist"]') as HTMLElement;
    expect(tablist.getAttribute('aria-label')).toBe('Challenge sections');

    const [overview, requirements, prizes] = buttons();
    expect(overview!.getAttribute('aria-selected')).toBe('true');
    expect(overview!.getAttribute('tabindex')).toBe('0');
    expect(requirements!.getAttribute('aria-selected')).toBe('false');
    expect(requirements!.getAttribute('tabindex')).toBe('-1');
    expect(prizes!.getAttribute('aria-selected')).toBe('false');
    expect(overview!.classList.contains('border-primary')).toBe(true);
    expect(requirements!.classList.contains('border-transparent')).toBe(true);
  });

  it('selects a tab on click and updates aria-selected and the bound model', () => {
    const [overview, requirements] = buttons();
    requirements!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.active()).toBe('requirements');
    expect(requirements!.getAttribute('aria-selected')).toBe('true');
    expect(requirements!.getAttribute('tabindex')).toBe('0');
    expect(overview!.getAttribute('aria-selected')).toBe('false');
    expect(overview!.getAttribute('tabindex')).toBe('-1');
  });

  it('moves selection with Arrow, Home and End keys and focuses the next tab', () => {
    const [overview, requirements, prizes] = buttons();
    const focusSpy = vi.spyOn(prizes!, 'focus');

    const right = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    requirements!.dispatchEvent(right);
    fixture.detectChanges();
    expect(right.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.active()).toBe('prizes');
    expect(prizes!.getAttribute('aria-selected')).toBe('true');
    expect(focusSpy).toHaveBeenCalledTimes(1);

    const left = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      bubbles: true,
      cancelable: true,
    });
    overview!.dispatchEvent(left);
    fixture.detectChanges();
    expect(fixture.componentInstance.active()).toBe('prizes');

    const end = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    overview!.dispatchEvent(end);
    fixture.detectChanges();
    expect(fixture.componentInstance.active()).toBe('prizes');

    const home = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true });
    prizes!.dispatchEvent(home);
    fixture.detectChanges();
    expect(fixture.componentInstance.active()).toBe('overview');

    const rightAgain = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    overview!.dispatchEvent(rightAgain);
    fixture.detectChanges();
    expect(fixture.componentInstance.active()).toBe('requirements');
    expect(requirements!.getAttribute('aria-selected')).toBe('true');
  });

  it('ignores unrelated keys', () => {
    const [, requirements] = buttons();
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    requirements!.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    expect(fixture.componentInstance.active()).toBe('overview');
  });
});

@Component({
  selector: 'test-dialog-host',
  imports: [UiDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-dialog
      [open]="open()"
      (openChange)="open.set($event)"
      title="Publish challenge?"
      description="Participants will see it immediately."
      [confirmLabel]="confirmLabel()"
      [cancelLabel]="cancelLabel()"
      [tone]="tone()"
      (confirmed)="confirmed.set(confirmed() + 1)"
      (cancelled)="cancelled.set(cancelled() + 1)"
    />
  `,
})
class DialogHostComponent {
  readonly open = signal(false);
  readonly confirmLabel = signal('Confirm');
  readonly cancelLabel = signal('Cancel');
  readonly tone = signal<'primary' | 'danger'>('primary');
  readonly confirmed = signal(0);
  readonly cancelled = signal(0);
}

describe('UiDialogComponent', () => {
  function setup() {
    const fixture = TestBed.createComponent(DialogHostComponent);
    fixture.detectChanges();
    return fixture;
  }

  function alertDialog(fixture: ReturnType<typeof setup>): HTMLElement | null {
    return fixture.nativeElement.querySelector('[role="alertdialog"]') as HTMLElement | null;
  }

  function buttons(fixture: ReturnType<typeof setup>): HTMLButtonElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('[role="alertdialog"] button'),
    ) as HTMLButtonElement[];
  }

  function overlay(fixture: ReturnType<typeof setup>): HTMLElement {
    return fixture.nativeElement.querySelector('ui-dialog > div') as HTMLElement;
  }

  it('renders nothing while closed and exposes labelled alertdialog content when open', () => {
    const fixture = setup();
    expect(alertDialog(fixture)).toBeNull();

    fixture.componentInstance.open.set(true);
    fixture.detectChanges();

    const dialog = alertDialog(fixture)!;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const titleId = dialog.getAttribute('aria-labelledby');
    const descriptionId = dialog.getAttribute('aria-describedby');
    expect(fixture.nativeElement.querySelector(`#${titleId}`)?.textContent).toContain(
      'Publish challenge?',
    );
    expect(fixture.nativeElement.querySelector(`#${descriptionId}`)?.textContent).toContain(
      'Participants will see it immediately.',
    );
    const [cancel, confirm] = buttons(fixture);
    expect(cancel!.textContent?.trim()).toBe('Cancel');
    expect(confirm!.textContent?.trim()).toBe('Confirm');
    expect(cancel!.classList.contains('border-border')).toBe(true);
    expect(confirm!.classList.contains('bg-primary')).toBe(true);
  });

  it('confirms, closes and emits confirmed without cancelling', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.open.set(true);
    fixture.detectChanges();

    buttons(fixture)[1]!.click();
    fixture.detectChanges();

    expect(host.confirmed()).toBe(1);
    expect(host.cancelled()).toBe(0);
    expect(host.open()).toBe(false);
    expect(alertDialog(fixture)).toBeNull();
  });

  it('cancels on Escape and on backdrop click but not on dialog content click', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.open.set(true);
    fixture.detectChanges();

    alertDialog(fixture)!.click();
    fixture.detectChanges();
    expect(host.cancelled()).toBe(0);
    expect(host.open()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(host.cancelled()).toBe(1);
    expect(host.confirmed()).toBe(0);
    expect(host.open()).toBe(false);
    expect(alertDialog(fixture)).toBeNull();

    host.open.set(true);
    fixture.detectChanges();
    expect(alertDialog(fixture)).toBeTruthy();
    overlay(fixture).click();
    fixture.detectChanges();
    expect(host.cancelled()).toBe(2);
    expect(host.open()).toBe(false);
    expect(alertDialog(fixture)).toBeNull();
  });

  it('supports custom labels and danger tone', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.confirmLabel.set('Publish');
    host.cancelLabel.set('Keep editing');
    host.tone.set('danger');
    host.open.set(true);
    fixture.detectChanges();

    const [cancel, confirm] = buttons(fixture);
    expect(cancel!.textContent?.trim()).toBe('Keep editing');
    expect(confirm!.textContent?.trim()).toBe('Publish');
    expect(confirm!.classList.contains('bg-error')).toBe(true);
    expect(confirm!.classList.contains('text-destructive-foreground')).toBe(true);
  });
});

describe('UiProgressComponent', () => {
  function render(
    value: number,
    tone: 'violet' | 'pink' | 'green' | 'amber' | 'blue' = 'violet',
    label = '',
  ) {
    const fixture = TestBed.createComponent(UiProgressComponent);
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('tone', tone);
    fixture.componentRef.setInput('label', label);
    fixture.detectChanges();
    return fixture;
  }

  function parts(fixture: ReturnType<typeof render>) {
    const track = fixture.nativeElement.querySelector('[role="progressbar"]') as HTMLElement;
    const bar = track.firstElementChild as HTMLElement;
    return { track, bar };
  }

  it('exposes progressbar semantics and clamps values to 0-100', () => {
    const over = render(150, 'violet', 'Submission progress');
    const overParts = parts(over);
    expect(overParts.track.getAttribute('aria-label')).toBe('Submission progress');
    expect(overParts.track.getAttribute('aria-valuemin')).toBe('0');
    expect(overParts.track.getAttribute('aria-valuemax')).toBe('100');
    expect(overParts.track.getAttribute('aria-valuenow')).toBe('100');
    expect(overParts.bar.style.width).toBe('100%');

    const under = render(-20);
    const underParts = parts(under);
    expect(underParts.track.getAttribute('aria-valuenow')).toBe('0');
    expect(underParts.bar.style.width).toBe('0%');
    expect(underParts.track.getAttribute('aria-label')).toBeNull();
  });

  it('rounds fractional values and applies tone classes', () => {
    const rounded = render(42.6);
    const roundedParts = parts(rounded);
    expect(roundedParts.track.getAttribute('aria-valuenow')).toBe('43');
    expect(roundedParts.bar.style.width).toBe('43%');
    expect(roundedParts.bar.classList.contains('bg-primary')).toBe(true);

    const tones = [
      ['pink', 'bg-secondary'],
      ['green', 'bg-success'],
      ['amber', 'bg-accent'],
      ['blue', 'bg-info'],
    ] as const;
    for (const [tone, token] of tones) {
      const fixture = render(50, tone);
      expect(parts(fixture).bar.classList.contains(token), `${tone} should include ${token}`).toBe(
        true,
      );
    }
  });
});
