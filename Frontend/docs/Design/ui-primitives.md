---
title: Arène UI primitives — Neo Violet kit
date: 2026-12-21
tags:
  - arene
  - angular
  - neo-violet
  - ui-kit
---

# UI primitives

All primitives are standalone Angular 21 components in `Frontend/arene/src/app/shared/ui/kit/` and are re-exported from both `@/shared/ui/kit` and `@/shared/ui`.

Tokens live in `Frontend/arene/src/styles.css` (`--primary #7c3aed`, `--ring #a78bfa`, typography 12/14/16/20/24/28/32/48, spacing 4/8/16/24/32/48/64, radius 2/4/6/8/12/9999, motion 150/250/350ms). Canonical data lives in `@/core/data/arena-fixtures`.

## Button — `UiButtonComponent`

Native `<button>` or `<a>` attribute selector: `button[uiButton], a[uiButton]`.
Inputs: `variant` = `primary | secondary | soft | danger | ghost | link` (default `primary`), `size` = `sm | md | lg | icon` (default `md`).

```html
<button uiButton variant="primary" type="button" (click)="save()">Save draft</button>
<a uiButton variant="secondary" routerLink="/challenges">Browse challenges</a>
<button uiButton variant="link" type="button" (click)="withdraw()">Withdraw</button>
```

## Badge — `UiBadgeComponent`

`<ui-badge [tone]="'violet' | 'pink' | 'amber' | 'green' | 'blue' | 'red' | 'neutral'">OPEN</ui-badge>`
Always give text content; never communicate status with color alone.

```html
<ui-badge tone="green">Open</ui-badge>
<ui-badge tone="amber">2 days</ui-badge>
```

## Card — `UiCardComponent`

White surface, `1px` border, `12px` radius. `padded` defaults to `true` (20px); set `[padded]="false"` for tables or custom layouts.

```html
<ui-card>
  <h2 class="text-base font-semibold">Needs your attention</h2>
</ui-card>
<ui-card [padded]="false"> ...table... </ui-card>
```

## Input — `UiInputComponent`

Reactive-forms ready (`ControlValueAccessor`). Inputs: `label` (required), `hint`, `error`, `type`, `placeholder`, `autocomplete`, `name`, `min`, `max`, `step`, `inputMode`, `required`, `inputId`.

```html
<ui-input label="GitHub repository URL" type="url" formControlName="repoUrl" [error]="repoError()" />
<ui-input label="Branch" formControlName="branch" hint="Default branch is main." />
```

## Checkbox — `UiCheckboxComponent`

Reactive-forms ready. Inputs: `label` (required), `hint`, `error`, `required`, `inputId`.

```html
<ui-checkbox label="I understand the commit SHA is frozen after submission." formControlName="acknowledge" />
```

## Metric and metric rail — `UiMetricComponent`, `UiMetricRailComponent`

`ui-metric` inputs: `value`, `label`, `tone` = `default | primary | amber | pink`. Project them inside `ui-metric-rail` (2 columns on mobile, 4 on `sm+`).

```html
<ui-metric-rail>
  <ui-metric value="06" label="Registrations" />
  <ui-metric value="03" label="Active submissions" />
  <ui-metric value="78%" label="Pass rate" />
  <ui-metric value="€1.5k" label="Prize earned" />
</ui-metric-rail>
```

## Table — `UiTableComponent`

Wraps a semantic `<table>` with horizontal overflow inside its card. Project `<thead>` and `<tbody>`; keep identifier, status and action in one row. `caption` input adds an accessible caption.

```html
<ui-card [padded]="false">
  <ui-table caption="My registrations">
    <thead><tr><th>Challenge</th><th>Status</th><th>Action</th></tr></thead>
    <tbody>
      <tr><td>AI for Tomorrow</td><td><ui-badge tone="amber">PENDING</ui-badge></td><td><button uiButton variant="link" type="button">Withdraw</button></td></tr>
    </tbody>
  </ui-table>
</ui-card>
```

## Tabs — `UiTabsComponent`

Inputs: `tabs` (`readonly { id, label }[]`, required), `active` (`model<string>`), `ariaLabel`. Arrow/Home/End keys move tabs; `aria-selected` and roving tabindex are handled.

```ts
readonly tabs = [{ id: 'overview', label: 'Overview' }, { id: 'requirements', label: 'Requirements' }];
readonly activeTab = signal('overview');
```
```html
<ui-tabs [tabs]="tabs" [(active)]="activeTab" ariaLabel="Challenge sections" />
@switch (activeTab()) { @case ('overview') { ... } }
```

## Progress — `UiProgressComponent`

Inputs: `value` (0–100), `tone` = `violet | pink | green | amber | blue`, `label` (accessible name).

```html
<ui-progress [value]="78" label="Submission progress" tone="violet" />
```

## Timeline — `UiTimelineComponent`

Input: `items` (`readonly { title, meta? }[]`).

```html
<ui-timeline [items]="submission.timeline" />
```

## Notice — `UiNoticeComponent`

Input: `tone` = `neutral | warning | error | success | info`. Use for real state only.

```html
<ui-notice tone="warning">Similarity flag: for jury review. This does not reject the submission.</ui-notice>
```

## Avatar — `UiAvatarComponent`

Inputs: `name`, `initials`, `size` = `sm | md | lg | xl`. Decorative (`aria-hidden`); pair with a visible name.

```html
<ui-avatar name="Ameen M." size="lg" />
<ui-avatar name="Sami Kader" size="sm" />
```

## Sidebar and mobile nav — `UiSidebarComponent`, `UiMobileNavComponent`

Input: `items` (`readonly UiNavItem[]`, from `navForRoles(roles)` in `navigation.ts`). Sidebar is hidden below `1000px`; mobile nav is a compact horizontal strip shown below `1000px`. Both mark the active item and set `aria-current="page"`.

```html
<ui-sidebar [items]="items()" />
<ui-mobile-nav [items]="items()" />
```

## Topbar — `UiTopbarComponent`

Inputs: `mode` = `public | app`, `authenticated`, `displayName`. Outputs: `login`, `logout`.

```html
<ui-topbar mode="public" [authenticated]="false" (login)="login()" />
<ui-topbar mode="app" [authenticated]="true" [displayName]="name()" (logout)="logout()" />
```

## Dialog — `UiDialogComponent`

Confirmation dialog with `role="alertdialog"`, Escape to cancel, and backdrop cancel. Inputs: `open` (`model(false)`), `title` (required), `description`, `confirmLabel`, `cancelLabel`, `tone` = `primary | danger`. Outputs: `confirmed`, `cancelled`.

```html
<ui-dialog
  [(open)]="publishOpen"
  title="Publish this challenge?"
  description="Published challenges become visible to all builders."
  confirmLabel="Publish"
  (confirmed)="publish()"
/>
```

## State surfaces — `UiEmptyStateComponent`, `UiLoadingStateComponent`, `UiErrorStateComponent`

Each renders alone for its surface state; never layer two states at once.

```html
<ui-empty-state title="No registrations yet" message="Browse challenges to apply." actionLabel="Browse challenges" (action)="browse()" />
<ui-loading-state label="Loading evaluation queue…" />
<ui-error-state message="The queue could not be loaded." (retry)="reload()" />
```
