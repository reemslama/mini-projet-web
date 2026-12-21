---
name: 'Arène'
description: 'Neo Violet visual design system for the Arène hackathon platform.'
title: 'Arène'
version: 2.0.0
generated: false

colors:
  primary: '#7c3aed'
  on-primary: '#ffffff'
  primary-hover: '#6d28d9'
  primary-pressed: '#5b21b6'
  secondary: '#ec4899'
  on-secondary: '#ffffff'
  accent: '#fbbf24'
  on-accent: '#1e1b2e'

  background: '#faf5ff'
  surface: '#ffffff'
  surface-dim: '#f5f0fa'
  surface-container: '#f3e8ff'
  surface-raised: '#ffffff'

  text-primary: '#1e1b2e'
  text-secondary: '#71677f'
  text-muted: '#958ba3'
  border: '#e9d5ff'
  border-subtle: '#f1e8f8'
  outline: '#a78bfa'

  success: '#15803d'
  on-success: '#ffffff'
  warning: '#b45309'
  on-warning: '#ffffff'
  error: '#dc2626'
  on-error: '#ffffff'
  info: '#0369a1'
  on-info: '#ffffff'

typography:
  display-lg:
    fontFamily: 'Figtree'
    fontSize: '48px'
    fontWeight: 700
    lineHeight: 1.2
  display-lg-mobile:
    fontFamily: 'Figtree'
    fontSize: '36px'
    fontWeight: 700
    lineHeight: 1.25
  headline-lg:
    fontFamily: 'Figtree'
    fontSize: '32px'
    fontWeight: 700
    lineHeight: 1.25
  headline-md:
    fontFamily: 'Figtree'
    fontSize: '28px'
    fontWeight: 600
    lineHeight: 1.25
  headline-sm:
    fontFamily: 'Figtree'
    fontSize: '24px'
    fontWeight: 600
    lineHeight: 1.3
  title-lg:
    fontFamily: 'Figtree'
    fontSize: '20px'
    fontWeight: 600
    lineHeight: 1.3
  title-md:
    fontFamily: 'Figtree'
    fontSize: '16px'
    fontWeight: 600
    lineHeight: 1.4
  body-md:
    fontFamily: 'Figtree'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: 'Figtree'
    fontSize: '14px'
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: 'Figtree'
    fontSize: '12px'
    fontWeight: 500
    lineHeight: 1.5

rounded:
  sm: '2px'
  DEFAULT: '4px'
  md: '6px'
  lg: '8px'
  xl: '12px'
  full: '9999px'

spacing:
  unit: '8px'
  xs: '4px'
  sm: '8px'
  md: '16px'
  lg: '24px'
  xl: '32px'
  2xl: '48px'
  3xl: '64px'

motion:
  fast:
    duration: '150ms'
    timingFunction: 'ease-out'
  standard:
    duration: '250ms'
    timingFunction: 'ease-in-out'
  slow:
    duration: '350ms'
    timingFunction: 'ease-in-out'

---

# Design System Specification

## Overview

Arène is a hackathon and builder-community platform. Its visual identity uses the **Neo Violet** palette: expressive violet as the primary brand color, pink as a supporting highlight, and warm amber for selected emphasis.

The interface should feel creative, energetic and technically credible without becoming visually noisy. Use a light, neutral-lavender canvas, white content surfaces, restrained borders and compact geometry.

This specification defines the visual foundation. Component behavior and application-specific business logic belong in the Angular implementation.

## Colors

### Brand palette

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Primary brand | `colors.primary` | `#7c3aed` | Primary actions, active navigation, key brand elements |
| On primary | `colors.on-primary` | `#ffffff` | Text and icons on primary backgrounds |
| Primary hover | `colors.primary-hover` | `#6d28d9` | Hover state for primary actions |
| Primary pressed | `colors.primary-pressed` | `#5b21b6` | Pressed state for primary actions |
| Secondary | `colors.secondary` | `#ec4899` | Secondary highlights, selected tags and decorative emphasis |
| On secondary | `colors.on-secondary` | `#ffffff` | Text and icons on secondary backgrounds |
| Secondary text | `colors.secondary-text` | `#9d174d` | Pink text on light surfaces (7.22:1 contrast) |
| Accent | `colors.accent` | `#fbbf24` | Deadlines, awards and limited high-attention highlights |
| On accent | `colors.on-accent` | `#1e1b2e` | Text and icons on amber backgrounds |

### Surface and text palette

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Page background | `colors.background` | `#faf5ff` | Main application canvas |
| Surface | `colors.surface` | `#ffffff` | Cards, dialogs, menus and panels |
| Surface dim | `colors.surface-dim` | `#f5f0fa` | Secondary page regions and subtle grouping |
| Surface container | `colors.surface-container` | `#f3e8ff` | Selected containers, input backgrounds and subtle active areas |
| Raised surface | `colors.surface-raised` | `#ffffff` | Popovers, menus and elevated surfaces |
| Primary text | `colors.text-primary` | `#1e1b2e` | Headings and primary content |
| Secondary text | `colors.text-secondary` | `#71677f` | Supporting text and descriptions |
| Muted text | `colors.text-muted` | `#958ba3` | Placeholder text and low-emphasis metadata |
| Border | `colors.border` | `#e9d5ff` | Card outlines, input borders and dividers |
| Subtle border | `colors.border-subtle` | `#f1e8f8` | Low-emphasis separators |
| Focus outline | `colors.outline` | `#a78bfa` | Keyboard focus indicators |

### Semantic status colors

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Success | `colors.success` | `#15803d` | Successful submissions and completed tasks |
| Warning | `colors.warning` | `#b45309` | Approaching deadlines and attention-needed states |
| Error | `colors.error` | `#dc2626` | Validation errors and destructive states |
| Error text | `colors.error-text` | `#b91c1c` | Error copy on light surfaces (5.89:1 contrast) |
| Info | `colors.info` | `#0369a1` | Informational messages and neutral updates |

Status colors communicate meaning and must not be substituted with brand colors. Pair status color with text or an icon; do not rely on color alone.

### Color usage principles

- Violet is the dominant interactive and brand color.
- Pink is a supporting highlight, not a second primary action color.
- Amber is reserved for deadlines, awards, prizes and a small number of important callouts.
- Use the page background for the canvas and white for most content surfaces.
- Avoid applying saturated brand colors to large areas when a subtle tint is sufficient.
- Use semantic tokens rather than hardcoded hex values in component styles.
- Check text contrast for every foreground/background pairing. Do not assume that a palette pairing is accessible merely because it is specified here.

## Typography

- **Display and body font:** Figtree
- **Base size:** 16px
- **Scale:** approximately 1.25 (Major Third)
- Use weight and size to establish hierarchy; avoid excessive use of bold text.

### Typography scale

| Level | Font family | Size | Weight | Line height | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Display large | Figtree | 48px | 700 | 1.2 | Landing-page hero headlines |
| Display large mobile | Figtree | 36px | 700 | 1.25 | Mobile hero headlines |
| Headline large | Figtree | 32px | 700 | 1.25 | Main page headings |
| Headline medium | Figtree | 28px | 600 | 1.25 | Major section headings |
| Headline small | Figtree | 24px | 600 | 1.3 | Subsection headings |
| Title large | Figtree | 20px | 600 | 1.3 | Card and panel titles |
| Title medium | Figtree | 16px | 600 | 1.4 | List and component titles |
| Body medium | Figtree | 16px | 400 | 1.5 | Main content and paragraphs |
| Body small | Figtree | 14px | 400 | 1.5 | Supporting content |
| Label small | Figtree | 12px | 500 | 1.5 | Metadata, labels and compact controls |

## Layout and Spacing

- **Base grid:** 8px
- **Screen margins:** 24px on standard desktop layouts; adapt responsively.
- **Content spacing:** use the spacing scale consistently.
- Prefer clear alignment and generous whitespace over decorative separators.

### Spacing scale

| Token | Value |
| :--- | :--- |
| `xs` | 4px |
| `sm` | 8px |
| `md` | 16px |
| `lg` | 24px |
| `xl` | 32px |
| `2xl` | 48px |
| `3xl` | 64px |

## Geometry and Shapes

| Token | Value |
| :--- | :--- |
| `rounded-sm` | 2px |
| `rounded` | 4px |
| `rounded-md` | 6px |
| `rounded-lg` | 8px |
| `rounded-xl` | 12px |
| `rounded-full` | 9999px |

- Use 8px for standard buttons, inputs and compact controls.
- Use 8–12px for cards and panels.
- Use pill shapes for badges and status chips when appropriate.
- Avoid excessive rounding that makes the interface feel toy-like.

## Elevation and Depth

- **Flat surface (`shadow-none`):** page canvas and most inline content.
- **Raised surface (`shadow-sm`):** interactive cards and sticky navigation.
- **Floating surface (`shadow-md`):** dropdown menus and popovers.
- **Overlay surface (`shadow-xl`):** dialogs and drawers.

Prefer borders and surface contrast to heavy shadows. Elevation should clarify layering, not decorate every container.

## Motion and Micro-interactions

| Motion | Duration | Timing function | Usage |
| :--- | :--- | :--- | :--- |
| Fast | 150ms | ease-out | Button states, focus feedback and switches |
| Standard | 250ms | ease-in-out | Tabs, menus and drawers |
| Slow | 350ms | ease-in-out | Larger panel transitions where needed |

- Respect `prefers-reduced-motion`.
- Avoid motion that delays access to content or blocks interaction.
- Keep hover and pressed transitions subtle and consistent.

## Component Guidelines

### Buttons

- Primary: violet background (`primary`), white text, 8px radius.
- Hover: `primary-hover`.
- Pressed: `primary-pressed`.
- Secondary: surface background, primary text, border.
- Tertiary: transparent background with primary-colored text.
- Destructive: semantic error color, with clear confirmation for consequential actions.
- Use consistent heights, padding and focus indicators.

### Cards and panels

- Use white surfaces, a subtle border and an 8–12px radius.
- Standard padding: 16–24px depending on density.
- Use violet-tinted surface containers for selected or highlighted cards.
- Do not use pink and amber as competing card backgrounds.

### Inputs

- Use a white or surface-container background, primary text and a visible border.
- On focus, use the violet outline and an appropriate border-color change.
- Provide persistent labels; placeholders are not substitutes for labels.
- Error and success states must include explanatory text or an accessible status indicator.

### Badges and status chips

- Use semantic status colors for states such as open, closing soon, submitted and completed.
- Use brand violet for category or neutral classification badges.
- Use pink for occasional secondary categorization.
- Use amber sparingly for deadlines and attention-needed highlights.

### Navigation

- Use primary text for inactive navigation labels and muted text for secondary navigation.
- Use a subtle violet-tinted surface and violet foreground for the active item.
- Keep navigation states visually distinct and keyboard accessible.

## Accessibility

- Maintain WCAG contrast requirements for text, controls and focus indicators.
- Never communicate status using color alone.
- Provide visible keyboard focus.
- Ensure interactive targets have practical hit areas.
- Support reduced-motion preferences.
- Test light and dark themes independently if a dark theme is implemented.

## Voice and Content Strategy

- **Clarity first:** use concise, action-oriented labels.
- **Builder-oriented:** emphasize creating, joining, collaborating and submitting.
- **Competitive but welcoming:** communicate challenge and achievement without unnecessary gamification.
- **Consistent hierarchy:** pair clear headings with scannable supporting copy.

## Do's and Don'ts

### Do

- Use semantic color, spacing and typography tokens.
- Keep violet as the primary interaction color.
- Use pink and amber selectively.
- Prefer consistent component geometry.
- Maintain contrast and accessible interaction states.
- Reuse shared Angular components across application features.

### Don't

- Introduce ad-hoc hardcoded colors when a token exists.
- Use every brand color in the same component without a clear purpose.
- Use amber as the default primary button color.
- Apply heavy shadows to every card.
- Add off-grid spacing without a layout reason.
- Create screen-specific copies of reusable components.

## Angular Implementation Notes

- Implement components using native Angular conventions.
- Use Angular inputs, outputs, signals and content projection where appropriate.
- Keep design tokens in centralized CSS custom properties.
- Keep visual components independent of application-specific business logic.
- Ensure components expose consistent variants and accessible states.
- Do not introduce React or StyleX into the Angular application.
