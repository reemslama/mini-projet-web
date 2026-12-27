# Arène redesign contract

Read this before touching a screen. It is the whole rule set.

## 1. What changed

The app dropped Astryx + Tailwind. The design system is now:

| File | Role |
| --- | --- |
| `src/styles/arena.css` | Every token, class and layout rule. Ported from `docs/Canva-design`. |
| `src/app/ui.tsx` | Every component. Also carries a compat layer with the old prop shapes (`label`, `renderCell`, `clickAction`, `isLoading`, `onChange(value)` …) so screens keep working. |
| `src/app/layouts.tsx` | `MarketingLayout` (landing only) and `AppLayout` (shared shell: left rail + top bar). |

**Hard rules**

1. No `@astryxdesign/*` import anywhere. Swap them for `../../app/ui` (merge into the existing `../../app/ui` import).
2. No `style={{ ... }}` with colours, spacing or type. Dynamic values only (widths from data, `grid-template-columns` set by `Grid`, `--p` scrubber fill).
3. No raw hex, no `bg-[…]`, no Tailwind classes. Everything is an `arena.css` class.
4. No `<div>` with `display:flex/grid` written by hand when a `VStack` / `HStack` / `Grid` / `Card` / `PageHeader` fits.
5. Do **not** edit `src/app/ui.tsx`, `src/app/layouts.tsx`, `src/styles/arena.css`, `src/app/App.tsx` or any file outside your group. If something is missing, compose existing classes; if it is truly impossible, report it instead of editing shared files.

## 2. The shell already exists

`App.tsx` wraps every screen in `<Shell crumb="…">` → `AppLayout` (rail + top bar + search + one primary action).

- A screen must **not** render a nav, header, footer or outer page padding.
- Screen body goes straight into `PageHeader` → content.
- Public screens (marketplace, leaderboard) use the same shell, they just get no role groups in the rail.

Landing (`/`) uses `MarketingLayout`; the auth screen (`/login`) is standalone `.page`.

## 3. Copy is French

The Canva files are French, so the UI is French: titles, section headings, descriptions, buttons, table headers, empty states, chips. Numbers use `formatDate` / `formatCurrency` from `ui.tsx` (already `fr-FR`). Keep data-driven strings (challenge titles, names) untouched.

Screen titles and descriptions: take them from `docs/design-spec/brief.txt`, which holds the exact French copy per screen in document order.

## 4. Screens keep their data layer

- Keep `useAsyncData` from `src/app/view-state` and the `api-clients/*` calls exactly as they are.
- Keep `StateView` around every fetch so loading / empty / error are honest.
- Never invent a number that the API returns: if a KPI has no source, drop the KPI.
- Where the design shows a figure the API does not expose, leave it out silently.

## 5. Component cheat sheet

```
PageHeader SectionHeading   title + description + one action row
KPI Card                    .card .kpi — design KPI row (label / value / detail)
Grid columns gap            auto-fit grid, minWidth in px
VStack/HStack gap vAlign    gap is a token index: 1=4px 2=8px 3=12px 4=16px 5=20px 6=24px 8=32px
DataTable data columns      columns: { key, header, renderCell?, align? }
StatusBadge status          maps API enums to French chips
Banner status title desc    .note.ok/.warn/.err/.info — status is never colour-only
EmptyState title desc       .empty inside the fetch surface
Selector label options      labelled <select>, hasClear / placeholder supported
TextInput TextArea NumberInput   label + value + onChange + isRequired/isOptional
TabList/Tab  Stepper/Step   context-driven, same props as before
CodeBlock code title        verification logs
useToast()                  showToast({ body })
```

Status colours are semantic only: `ok` #198100, `err` #c9303a, `info` #0074e2, `warn` #8a5a00. Never a status without a label.

## 6. Definition of done

```
cd Frontend && bun check
```

Errors inside your own files are yours. Errors in files outside your group are another agent's — ignore them. No `@astryxdesign` reference may remain in your files.

## 7. Reference material

```
docs/design-spec/brief.txt            French copy for every screen, in order
docs/design-spec/landing.txt          landing copy
docs/design-spec/auth.txt             auth copy
docs/design-spec/Developer-view.txt   shell + developer dashboard copy
docs/design-spec/body-*.html          exact markup of the three Canva screens
docs/design-spec/*.css                the source stylesheets (arena.css is their merge)
```
