/**
 * Arène UI primitives — Canva design system (Frontend/docs/Canva-design).
 *
 * These components own every piece of markup and styling in the app:
 * pages compose them with the classes defined in src/styles/arena.css and
 * never carry inline styles or raw colours.
 *
 * Several components keep the prop shape of the previous Astryx layer
 * (label / variant / renderCell / clickAction …) so screens only had to
 * swap their import.
 */

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";
import type { ViewState } from "./view-state";

/* ------------------------------------------------------------------ text */

export type TextProps = {
  type?: "body" | "supporting" | "label" | "code" | "large" | "display";
  color?: "primary" | "secondary" | "tertiary" | "inherit";
  weight?: "regular" | "medium" | "semibold" | "bold" | "normal";
  maxLines?: number;
  size?: string | number;
  children?: ReactNode;
  className?: string;
};

const TEXT_TYPE_CLASS: Record<string, string> = {
  body: "",
  supporting: "t-supporting",
  label: "t-label",
  code: "t-code",
  large: "t-large",
  display: "t-display",
};

const TEXT_COLOR_CLASS: Record<string, string> = {
  primary: "",
  secondary: "muted",
  tertiary: "faint",
  inherit: "",
};

const TEXT_WEIGHT_CLASS: Record<string, string> = {
  regular: "fw-regular",
  medium: "fw-medium",
  semibold: "fw-semibold",
  bold: "fw-bold",
  normal: "",
};

export function Text({
  type = "body",
  color,
  weight,
  hasTabularNumbers,
  maxLines,
  size,
  children,
  className,
}: TextProps & { hasTabularNumbers?: boolean }) {
  void size;
  const classes = [
    TEXT_TYPE_CLASS[type] ?? "",
    color ? TEXT_COLOR_CLASS[color] ?? "" : "",
    weight ? TEXT_WEIGHT_CLASS[weight] ?? "" : "",
    hasTabularNumbers ? "tabular" : "",
    maxLines === 2 ? "clamp-2" : maxLines === 3 ? "clamp-3" : maxLines ? "clamp-4" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  return <span className={classes || undefined}>{children}</span>;
}

export function Heading({
  level = 2,
  children,
  id,
  className,
  textWrap,
  accessibilityLevel,
  maxLines,
  type,
}: {
  level?: 1 | 2 | 3 | 4;
  children: ReactNode;
  id?: string;
  className?: string;
  textWrap?: string;
  accessibilityLevel?: number;
  maxLines?: number;
  type?: string;
}) {
  void accessibilityLevel;
  void maxLines;
  void type;
  const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4";
  return (
    <Tag id={id} className={`${textWrap === "balance" ? "text-balance" : ""} ${className ?? ""}`.trim()}>
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------------------ link */

export type LinkProps = {
  href?: string;
  to?: string;
  type?: "body" | "supporting" | "label" | "code" | "large";
  color?: "primary" | "secondary" | "tertiary" | "inherit";
  weight?: "regular" | "medium" | "semibold" | "bold";
  isDisabled?: boolean;
  isExternalLink?: boolean;
  onClick?: () => void;
  children?: ReactNode;
  className?: string;
  title?: string;
  ariaLabel?: string;
};

export function Link({
  href,
  to,
  type,
  color,
  weight,
  isDisabled,
  isExternalLink,
  onClick,
  children,
  className,
  title,
  ariaLabel,
}: LinkProps) {
  const classes = [
    type ? TEXT_TYPE_CLASS[type] ?? "" : "",
    color ? TEXT_COLOR_CLASS[color] ?? "" : "",
    weight ? TEXT_WEIGHT_CLASS[weight] ?? "" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  const content = children;
  const common = {
    className: classes || undefined,
    onClick,
    title,
    "aria-label": ariaLabel,
    ...(isExternalLink ? { target: "_blank", rel: "noreferrer" } : {}),
    ...(isDisabled ? { "aria-disabled": true as const, onClick: undefined } : {}),
  };

  if (to) {
    return (
      <RouterLink to={to} {...common}>
        {content}
      </RouterLink>
    );
  }
  return (
    <a href={href ?? "#"} {...common}>
      {content}
    </a>
  );
}

/* --------------------------------------------------------------- stacks */

export function VStack({
  gap = 3,
  vAlign,
  hAlign,
  wrap,
  children,
  className,
  height,
  width,
  maxWidth,
  minWidth,
}: {
  gap?: number;
  vAlign?: "start" | "center" | "end" | "stretch";
  hAlign?: "start" | "center" | "end" | "between";
  wrap?: "wrap" | "nowrap";
  children: ReactNode;
  className?: string;
  height?: string | number;
  width?: string | number;
  maxWidth?: string | number;
  minWidth?: string | number;
}) {
  const classes = [
    "stack",
    `gap-${gap}`,
    vAlign === "center" ? "center-items" : "",
    vAlign === "start" ? "v-top" : "",
    vAlign === "end" ? "v-bottom" : "",
    hAlign === "end" ? "end" : "",
    hAlign === "start" ? "start" : "",
    hAlign === "center" ? "center" : "",
    wrap === "nowrap" ? "nowrap" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  const style: Record<string, string | number> = {};
  if (height !== undefined) style.height = height;
  if (width !== undefined) style.width = width;
  if (maxWidth !== undefined) style.maxWidth = maxWidth;
  if (minWidth !== undefined) style.minWidth = minWidth;
  return (
    <div className={classes} style={Object.keys(style).length > 0 ? style : undefined}>
      {children}
    </div>
  );
}

export function HStack({
  gap = 2,
  vAlign,
  hAlign,
  wrap = "wrap",
  children,
  className,
  height,
  width,
  maxWidth,
  minWidth,
}: {
  gap?: number;
  vAlign?: "start" | "center" | "end" | "stretch";
  hAlign?: "start" | "center" | "end" | "between";
  wrap?: "wrap" | "nowrap";
  children: ReactNode;
  className?: string;
  height?: string | number;
  width?: string | number;
  maxWidth?: string | number;
  minWidth?: string | number;
}) {
  const classes = [
    "hstack",
    `gap-${gap}`,
    vAlign === "start" ? "v-top" : "",
    vAlign === "end" ? "v-bottom" : "",
    hAlign === "end" ? "end" : "",
    hAlign === "start" ? "start" : "",
    hAlign === "center" ? "center" : "",
    hAlign === "between" ? "between-auto" : "",
    wrap === "nowrap" ? "nowrap" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  const style: Record<string, string | number> = {};
  if (height !== undefined) style.height = height;
  if (width !== undefined) style.width = width;
  if (maxWidth !== undefined) style.maxWidth = maxWidth;
  if (minWidth !== undefined) style.minWidth = minWidth;
  return (
    <div className={classes} style={Object.keys(style).length > 0 ? style : undefined}>
      {children}
    </div>
  );
}

export function StackItem({
  size,
  children,
}: {
  size?: "fill" | "auto" | "static";
  children?: ReactNode;
}) {
  return <div className={size === "fill" ? "fill" : undefined}>{children}</div>;
}

export function Divider({ orientation = "horizontal" }: { orientation?: "horizontal" | "vertical" }) {
  return <hr className={orientation === "vertical" ? "divider-v" : "divider"} />;
}

/* --------------------------------------------------------------- button */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "link";

export function Button({
  label,
  variant = "secondary",
  size = "md",
  href,
  to,
  clickAction,
  onClick,
  isDisabled,
  isBusy,
  isLoading,
  icon,
  type = "button",
  className,
  ariaLabel,
  title,
}: {
  label: ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  href?: string;
  to?: string;
  clickAction?: () => void;
  onClick?: () => void;
  isDisabled?: boolean;
  isBusy?: boolean;
  isLoading?: boolean;
  icon?: ReactNode;
  type?: "button" | "submit";
  className?: string;
  ariaLabel?: string;
  title?: string;
}) {
  isBusy = isBusy || isLoading;
  const variantClass =
    variant === "primary"
      ? "btn-primary"
      : variant === "secondary"
        ? "btn-secondary"
        : variant === "destructive"
          ? "btn-danger"
          : variant === "link"
            ? "btn-link"
            : "btn-ghost";
  const sizeClass = size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : "";
  const classes = ["btn", variantClass, sizeClass, className ?? ""].filter(Boolean).join(" ");
  const handle = onClick ?? clickAction;
  const content = (
    <>
      {icon}
      {isBusy ? "…" : label}
    </>
  );

  if (href || to) {
    return to ? (
      <RouterLink to={to} className={classes} aria-label={ariaLabel} title={title}>
        {content}
      </RouterLink>
    ) : (
      <a href={href} className={classes} aria-label={ariaLabel} title={title}>
        {content}
      </a>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      onClick={handle}
      disabled={isDisabled || isBusy}
      aria-label={ariaLabel}
      title={title}
    >
      {content}
    </button>
  );
}

/* ---------------------------------------------------------------- badge */

const BADGE_VARIANT_CLASS: Record<string, string> = {
  neutral: "chip plain",
  muted: "chip plain",
  info: "chip info",
  success: "chip ok",
  warning: "chip warn",
  error: "chip err",
  primary: "chip",
};

export function Badge({
  label,
  variant = "neutral",
}: {
  label: ReactNode;
  variant?: string;
}) {
  const base = BADGE_VARIANT_CLASS[variant] ?? "chip plain";
  const extra = variant === "primary" ? " chip-ink" : "";
  return <span className={`${base}${extra}`}>{label}</span>;
}

/* --------------------------------------------------------------- banner */

export function Banner({
  status = "info",
  title,
  description,
  startContent,
  endContent,
  isDismissable,
  onDismiss,
  isBusy,
}: {
  status?: "info" | "success" | "warning" | "error" | "neutral";
  title?: ReactNode;
  description?: ReactNode;
  startContent?: ReactNode;
  endContent?: ReactNode;
  isDismissable?: boolean;
  onDismiss?: () => void;
  isBusy?: boolean;
}) {
  const noteClass =
    status === "success"
      ? "note ok"
      : status === "warning"
        ? "note warn"
        : status === "error"
          ? "note err"
          : "note info";
  return (
    <div className={noteClass} role={status === "error" ? "alert" : "status"}>
      {startContent}
      <div className="stack gap-1">
        {title ? <b>{title}</b> : null}
        {description ? <span>{description}</span> : null}
      </div>
      {endContent}
      {isDismissable && onDismiss ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDismiss} disabled={isBusy} aria-label="Fermer">
          ×
        </button>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------- empty/skel */

export function EmptyState({
  title,
  description,
  actions,
  isCompact,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  isCompact?: boolean;
}) {
  return (
    <div className="empty" style={isCompact ? { padding: "24px 16px" } : undefined}>
      <b>{title}</b>
      {description ? <span>{description}</span> : null}
      {actions ? <div className="row center" style={{ marginTop: 12 }}>{actions}</div> : null}
    </div>
  );
}

export function Skeleton({ height = 12 }: { height?: number; index?: number }) {
  return <div className="skel" style={{ height }} />;
}

/* ---------------------------------------------------------------- list */

export function List({
  children,
  className,
  hasDividers,
}: {
  children: ReactNode;
  className?: string;
  hasDividers?: boolean;
  density?: string;
}) {
  return (
    <ul className={`list-clean ${hasDividers ? "list-divided" : ""} ${className ?? ""}`}>
      {children}
    </ul>
  );
}

export function ListItem({
  children,
  label,
  description,
  endContent,
  startContent,
  icon,
}: {
  children?: ReactNode;
  label?: ReactNode;
  description?: ReactNode;
  endContent?: ReactNode;
  startContent?: ReactNode;
  icon?: ReactNode;
}) {
  if (label === undefined) return <li>{children}</li>;
  return (
    <li className="list-item">
      <span className="row gap-2 fill">
        {icon}
        {startContent}
        <span className="stack gap-0 fill">
          <span className="fw-medium">{label}</span>
          {description ? <span className="small">{description}</span> : null}
        </span>
      </span>
      {endContent}
    </li>
  );
}

/* -------------------------------------------------------------- layout */

const padClass = (padding?: number) => (padding === undefined ? "" : `pad-${padding}`);

export function Layout({
  children,
  className,
  height,
  contentWidth,
  header,
  content,
  footer,
  end,
  hasDivider,
  defaultHasDividers,
}: {
  children?: ReactNode;
  className?: string;
  variant?: string;
  height?: string;
  contentWidth?: number;
  contentPadding?: number;
  topNav?: ReactNode;
  sideNav?: ReactNode;
  header?: ReactNode;
  content?: ReactNode;
  footer?: ReactNode;
  end?: ReactNode;
  padding?: number;
  hasDivider?: boolean;
  defaultHasDividers?: boolean;
}) {
  const style: Record<string, string | number> = {};
  if (height === "fill") style.minHeight = "100%";
  if (contentWidth !== undefined) style.maxWidth = contentWidth;
  const body = end ? (
    <div className="layout-cols">
      <div className="fill">{content ?? children}</div>
      <div>{end}</div>
    </div>
  ) : (
    (content ?? children)
  );
  return (
    <div className={`${hasDivider || defaultHasDividers ? "with-divider" : ""} ${className ?? ""}`} style={Object.keys(style).length ? style : undefined}>
      {header}
      {body}
      {footer}
    </div>
  );
}

export function LayoutContent({
  children,
  className,
  padding,
  role,
}: {
  children: ReactNode;
  className?: string;
  padding?: number;
  role?: string;
}) {
  const classes = [className ?? "", padding !== undefined ? `pad-${padding}` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div role={role} className={classes || undefined}>
      {children}
    </div>
  );
}

export function LayoutPanel({
  children,
  padding,
  width,
  hasDivider,
  role,
  className,
  label,
}: {
  children: ReactNode;
  padding?: number;
  width?: number;
  hasDivider?: boolean;
  role?: string;
  className?: string;
  label?: string;
}) {
  const classes = [
    "card",
    padClass(padding),
    hasDivider ? "with-divider" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div role={role} aria-label={label} className={classes} style={width ? { width } : undefined}>
      {children}
    </div>
  );
}

export function LayoutHeader({
  children,
  hasDivider = false,
  label,
  className,
}: {
  children?: ReactNode;
  hasDivider?: boolean;
  label?: string;
  className?: string;
}) {
  const classes = ["layout-header", hasDivider ? "with-divider" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  return (
    <header className={classes} aria-label={label}>
      {children}
    </header>
  );
}

export function Section({
  children,
  variant = "section",
  dividers = [],
  paddingInline = 6,
  paddingBlock = 6,
  className,
  padding,
}: {
  children: ReactNode;
  variant?: string;
  dividers?: string[];
  paddingInline?: number;
  paddingBlock?: number;
  className?: string;
  padding?: number;
}) {
  const classes = [
    "section-block",
    dividers.includes("top") ? "with-top" : "",
    dividers.includes("bottom") ? "with-bottom" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <section
      className={classes}
      style={{
        paddingInline: `${(padding ?? paddingInline) * 4}px`,
        paddingBlock: `${(padding ?? paddingBlock) * 4}px`,
      }}
    >
      {children}
    </section>
  );
}

/* ------------------------------------------------------------- dialog */

export function AlertDialog({
  isOpen,
  title,
  description,
  actionLabel,
  onAction,
  onOpenChange,
  isActionLoading,
  actionVariant = "destructive",
  cancelLabel = "Cancel",
}: {
  isOpen: boolean;
  title: string;
  description?: string;
  actionLabel: string;
  onAction: () => void | Promise<void>;
  onOpenChange: (isOpen: boolean) => void;
  isActionLoading?: boolean;
  actionVariant?: "destructive" | "primary" | "secondary";
  cancelLabel?: string;
}) {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop" role="presentation" onClick={() => onOpenChange(false)}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
        <div className="row end gap-2" style={{ marginTop: 20 }}>
          <Button label={cancelLabel} variant="secondary" clickAction={() => onOpenChange(false)} />
          <Button
            label={actionLabel}
            variant={actionVariant === "primary" ? "primary" : actionVariant === "secondary" ? "secondary" : "destructive"}
            isBusy={isActionLoading}
            clickAction={() => void onAction()}
          />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ selector */

export type SelectorOption = { value: string; label: string };

export function Selector({
  label,
  options,
  value,
  onChange,
  placeholder,
  hasClear,
  size = "md",
  isLabelHidden,
  description,
  width,
  isRequired,
  isOptional,
  isDisabled,
  hasSearch,
  status,
}: {
  label: string;
  options: SelectorOption[];
  value?: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  hasClear?: boolean;
  size?: "sm" | "md";
  isLabelHidden?: boolean;
  description?: ReactNode;
  width?: number;
  isRequired?: boolean;
  isOptional?: boolean;
  isDisabled?: boolean;
  hasSearch?: boolean;
  status?: { type?: string; message?: string };
}) {
  void hasClear;
  void hasSearch;
  const id = `sel-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className={`field selector ${size === "sm" ? "selector-sm" : ""}`}>
      <label htmlFor={id} className={isLabelHidden ? "hidden" : undefined}>
        {label}
        {isRequired ? <span className="faint"> *</span> : null}
        {isOptional ? <span className="faint"> · facultatif</span> : null}
      </label>
      <select
        id={id}
        className="input"
        value={value ?? ""}
        disabled={isDisabled}
        required={isRequired}
        style={width ? { width } : undefined}
        onChange={(event) => onChange(event.target.value || null)}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {status?.message ? (
        <span className={`hint ${status.type === "error" ? "bad" : ""}`}>{status.message}</span>
      ) : null}
      {description ? <span className="hint">{description}</span> : null}
    </div>
  );
}

/* ------------------------------------------------------------ app parts */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div className="stack gap-1">
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="row gap-2">{actions}</div> : null}
    </div>
  );
}

export function SectionHeading({
  title,
  description,
  actions,
  level = 2,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  level?: 2 | 3 | 4;
}) {
  return (
    <div className="between" style={{ alignItems: "flex-end", marginBottom: 8 }}>
      <div className="stack gap-1">
        <Heading level={level}>{title}</Heading>
        {description ? <p className="small">{description}</p> : null}
      </div>
      {actions ? <div className="row gap-2">{actions}</div> : null}
    </div>
  );
}

export function LoadingContent({ rows = 4 }: { rows?: number }) {
  return (
    <div className="stack gap-3" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={i === 0 ? 24 : 44} />
      ))}
    </div>
  );
}

export function ErrorNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Banner
      status="error"
      title="Impossible de charger ces données"
      description={message}
      endContent={
        onRetry ? <Button label="Réessayer" variant="secondary" size="sm" clickAction={onRetry} /> : undefined
      }
    />
  );
}

export function StateView<T>({
  state,
  render,
  emptyTitle = "Aucun enregistrement",
  emptyDescription,
  emptyActions,
  onRetry,
  skeletonRows = 4,
}: {
  state: ViewState<T>;
  render: (data: T) => ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActions?: ReactNode;
  onRetry?: () => void;
  skeletonRows?: number;
}) {
  if (state.status === "loading") return <LoadingContent rows={skeletonRows} />;
  if (state.status === "error") {
    return <ErrorNotice message={state.error.message} onRetry={onRetry} />;
  }
  if (state.status === "empty") {
    return <EmptyState title={emptyTitle} description={emptyDescription} actions={emptyActions} />;
  }
  return <>{render(state.data)}</>;
}

/* -------------------------------------------------------------- table */

export type TableColumn<T> = {
  key: string;
  header: ReactNode;
  renderCell?: (row: T) => ReactNode;
  align?: "left" | "right" | "start" | "end";
  width?: string;
};

function readCell<T>(row: T, key: string): ReactNode {
  const value = (row as Record<string, unknown>)[key];
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function DataTable<T>({
  data,
  columns,
  idKey,
  emptyTitle = "Aucun enregistrement",
  hasHover = true,
}: {
  data: T[];
  columns: TableColumn<T>[];
  idKey: (keyof T & string) | ((item: T) => string | number);
  emptyTitle?: string;
  hasHover?: boolean;
}) {
  const rows = Array.isArray(data) ? data : [];
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} isCompact />;
  }
  const rowId = (row: T, index: number): string =>
    typeof idKey === "function" ? String(idKey(row)) : String((row as Record<string, unknown>)[idKey] ?? index);

  return (
    <div className="table-wrap">
      <table className={hasHover ? "hover-rows" : undefined}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={column.align === "right" || column.align === "end" ? "num" : undefined}
                style={column.width ? { width: column.width } : undefined}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowId(row, index)}>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={column.align === "right" || column.align === "end" ? "num" : undefined}
                >
                  {column.renderCell ? column.renderCell(row) : readCell(row, column.key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ConfirmAction({
  isOpen,
  title,
  description,
  actionLabel,
  onAction,
  onOpenChange,
  isActionLoading,
  actionVariant = "destructive",
}: {
  isOpen: boolean;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void | Promise<void>;
  onOpenChange: (isOpen: boolean) => void;
  isActionLoading?: boolean;
  actionVariant?: "destructive" | "primary" | "secondary";
}) {
  return (
    <AlertDialog
      isOpen={isOpen}
      title={title}
      description={description}
      actionLabel={actionLabel}
      onAction={onAction}
      onOpenChange={onOpenChange}
      isActionLoading={isActionLoading}
      actionVariant={actionVariant}
      cancelLabel="Annuler"
    />
  );
}

/* ------------------------------------------------------------ form bits */

export function Field({
  label,
  htmlFor,
  hint,
  hintTone,
  children,
  actions,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  hintTone?: "default" | "bad";
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="field">
      <div className="between" style={{ flexWrap: "nowrap" }}>
        <label htmlFor={htmlFor}>{label}</label>
        {actions}
      </div>
      {children}
      {hint ? <span className={`hint ${hintTone === "bad" ? "bad" : ""}`}>{hint}</span> : null}
    </div>
  );
}

/* ------------------------------------------------------------- status */

const STATUS_VARIANTS: Record<string, string> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
  IN_PROGRESS: "info",
  JUDGING: "warning",
  CLOSED: "neutral",
  CANCELLED: "error",
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "error",
  WITHDRAWN: "neutral",
  SUBMITTED: "info",
  VERIFYING: "warning",
  PASSED: "success",
  QUEUED: "neutral",
  RUNNING: "info",
  COMPLETED: "success",
  FAIL: "error",
  FAILED: "error",
  PASS: "success",
  ERROR: "error",
  ACTIVE: "success",
  SUSPENDED: "error",
  EQUIPE: "info",
  SOLO: "info",
  VALIDEE: "success",
  REFUSEE: "error",
  EN_ATTENTE: "warning",
  GAGNANTE: "success",
  UNKNOWN: "neutral",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publié",
  IN_PROGRESS: "En cours",
  JUDGING: "Jugement",
  CLOSED: "Clôturé",
  CANCELLED: "Annulé",
  PENDING: "En attente",
  ACCEPTED: "Acceptée",
  REJECTED: "Refusée",
  WITHDRAWN: "Retirée",
  SUBMITTED: "Soumise",
  VERIFYING: "Vérification",
  PASSED: "Réussi",
  QUEUED: "En file",
  RUNNING: "En cours",
  COMPLETED: "Terminé",
  FAIL: "Échec",
  FAILED: "Échec",
  PASS: "Réussi",
  ERROR: "Erreur",
  ACTIVE: "Actif",
  SUSPENDED: "Suspendu",
  EQUIPE: "Équipe",
  SOLO: "Solo",
  VALIDEE: "Validée",
  REFUSEE: "Refusée",
  EN_ATTENTE: "En attente",
  GAGNANTE: "Gagnante",
  UNKNOWN: "Inconnu",
};

function humanizeStatus(status: string): string {
  return (
    STATUS_LABELS[status] ??
    status.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function StatusBadge({ status }: { status?: string | null }) {
  const raw = status && status.trim() ? status.trim() : "UNKNOWN";
  return <Badge label={humanizeStatus(raw)} variant={STATUS_VARIANTS[raw] ?? "neutral"} />;
}

/* ------------------------------------------------------------ formats */

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("fr-FR", { dateStyle: "medium" });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function formatCurrency(amount?: number | string | null, currency?: string | null): string {
  if (amount === undefined || amount === null) return "—";
  const numeric = typeof amount === "number" ? amount : Number(amount);
  if (Number.isNaN(numeric)) return String(amount);
  const code = currency || "EUR";
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 0,
    }).format(numeric);
  } catch {
    return `${numeric} ${code}`;
  }
}

/* ------------------------------------------------------- shared layout */

export function KPI({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className="card kpi">
      <span className="label">{label}</span>
      <span className="v">{value}</span>
      {detail ? <span className="d">{detail}</span> : null}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className,
  padding = 4,
  height,
  hasDivider,
  isInteractive,
  elevation,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padding?: number;
  height?: string | number;
  hasDivider?: boolean;
  isInteractive?: boolean;
  elevation?: string;
}) {
  void elevation;
  return (
    <div
      className={`card ${hasDivider ? "with-divider" : ""} ${isInteractive ? "card-interactive" : ""} ${className ?? ""}`}
      style={height !== undefined ? { height } : undefined}
    >
      {title || actions ? (
        <div className="card-head">
          <div className="stack gap-1">
            <h2>{title}</h2>
            {description ? <p className="small">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className={padding === 0 ? "" : `pad-${padding}`}>{children}</div>
    </div>
  );
}

export function Avatar({ name, src, size = "md" }: { name: string; src?: string; size?: "md" | "lg" }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className={`avatar ${size === "lg" ? "lg" : ""}`}>
      {src ? <img src={src} alt={name} width="100%" height="100%" /> : initials}
    </span>
  );
}

/* -------------------------------------------------------------- toast */

export function Toast({ message, visible }: { message: string; visible: boolean }) {
  return (
    <div className={`toast ${visible ? "show" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}

/* ====================================================== compat layer ===
 * The screens below were written against the previous component library.
 * These renderers give the same prop shapes with Arène markup, so a screen
 * only changes its import to move onto the design system.
 * ==================================================================== */

/** Auto-fit grid driven by a minimum column width. */
export function Grid({
  columns,
  gap = 4,
  align = "stretch",
  children,
  className,
}: {
  columns?: { minWidth?: number; max?: number; repeat?: "fit" | "fixed" };
  gap?: number;
  align?: "start" | "center" | "end" | "stretch";
  children: ReactNode;
  className?: string;
}) {
  const minWidth = columns?.minWidth ?? 200;
  const max = columns?.max;
  const template = max
    ? `repeat(auto-fit, minmax(min(${minWidth}px, ${100 / max}%), 1fr))`
    : `repeat(auto-fit, minmax(${minWidth}px, 1fr))`;
  const alignClass =
    align === "start" ? "v-top" : align === "center" ? "center-items" : align === "end" ? "v-bottom" : "";
  return (
    <div
      className={["grid", `gap-${gap}`, alignClass, className ?? ""].filter(Boolean).join(" ")}
      style={{ gridTemplateColumns: template }}
    >
      {children}
    </div>
  );
}

export function FormLayout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
  defaultOptionality?: "optional" | "required";
}) {
  return <div className={`stack gap-4 ${className ?? ""}`}>{children}</div>;
}

/* ------------------------------------------------------------ controls */

type FieldShellProps = {
  label?: ReactNode;
  description?: ReactNode;
  isRequired?: boolean;
  isOptional?: boolean;
  isDisabled?: boolean;
  hasError?: boolean;
  id?: string;
  status?: { type?: string; message?: string };
};

function fieldId(label: ReactNode, id?: string): string {
  if (id) return id;
  const text = typeof label === "string" ? label : "field";
  return `f-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function FieldShell({
  label,
  description,
  isRequired,
  isOptional,
  hasError,
  id,
  hint,
  status,
  children,
}: FieldShellProps & { hint?: ReactNode; children: (id: string) => ReactNode }) {
  const controlId = fieldId(label, id);
  const isBad = hasError || status?.type === "error";
  return (
    <div className="field">
      {label ? (
        <label htmlFor={controlId}>
          {label}
          {isRequired ? <span className="faint"> *</span> : null}
          {isOptional ? <span className="faint"> · facultatif</span> : null}
        </label>
      ) : null}
      {children(controlId)}
      {hint ? <span className={`hint ${isBad ? "bad" : ""}`}>{hint}</span> : null}
      {status?.message ? (
        <span className={`hint ${status.type === "error" ? "bad" : ""}`}>{status.message}</span>
      ) : null}
      {description ? <span className="hint">{description}</span> : null}
    </div>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  description,
  isRequired,
  isOptional,
  isDisabled,
  hasError,
  id,
  name,
  status,
  startIcon,
  inputMode,
  width,
  hasClear,
}: FieldShellProps & {
  label?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  description?: ReactNode;
  name?: string;
  startIcon?: ReactNode;
  inputMode?: string;
  width?: number;
  hasClear?: boolean;
}) {
  void startIcon;
  void hasClear;
  return (
    <FieldShell
      label={label}
      description={description}
      isRequired={isRequired}
      isOptional={isOptional}
      hasError={hasError}
      id={id}
      status={status}
    >
      {(controlId) => (
        <input
          id={controlId}
          name={name}
          className={`input ${hasError ? "bad" : ""}`}
          type={type}
          value={value}
          placeholder={placeholder}
          disabled={isDisabled}
          required={isRequired}
          inputMode={inputMode as "text" | "numeric" | "decimal" | undefined}
          style={width ? { width } : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FieldShell>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 4,
  placeholder,
  description,
  isRequired,
  isOptional,
  isDisabled,
  hasError,
  id,
  status,
}: FieldShellProps & {
  label?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  description?: ReactNode;
}) {
  return (
    <FieldShell
      label={label}
      description={description}
      isRequired={isRequired}
      isOptional={isOptional}
      hasError={hasError}
      id={id}
      status={status}
    >
      {(controlId) => (
        <textarea
          id={controlId}
          className={`input ${hasError ? "bad" : ""}`}
          rows={rows}
          value={value}
          placeholder={placeholder}
          disabled={isDisabled}
          required={isRequired}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FieldShell>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  min,
  max,
  step,
  placeholder,
  description,
  isRequired,
  isOptional,
  isDisabled,
  hasError,
  id,
  status,
  isIntegerOnly,
}: FieldShellProps & {
  label?: ReactNode;
  value: number | null;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  description?: ReactNode;
  isIntegerOnly?: boolean;
}) {
  return (
    <FieldShell
      label={label}
      description={description}
      isRequired={isRequired}
      isOptional={isOptional}
      hasError={hasError}
      id={id}
      status={status}
    >
      {(controlId) => (
        <input
          id={controlId}
          className={`input mono ${hasError ? "bad" : ""}`}
          type="number"
          value={value === null || Number.isNaN(value) ? "" : value}
          min={min}
          max={max}
          step={isIntegerOnly ? 1 : step}
          placeholder={placeholder}
          disabled={isDisabled}
          required={isRequired}
          onChange={(event) => onChange(isIntegerOnly ? Math.round(Number(event.target.value)) : Number(event.target.value))}
        />
      )}
    </FieldShell>
  );
}

/* --------------------------------------------------------- metadata list */

export function MetadataList({
  children,
  columns = 1,
  className,
  orientation,
  label,
}: {
  children: ReactNode;
  columns?: number | "multi" | "single";
  className?: string;
  orientation?: string;
  label?: unknown;
}) {
  void orientation;
  void label;
  const count = typeof columns === "number" ? columns : columns === "single" ? 1 : 2;
  return (
    <dl
      className={`kv ${className ?? ""}`}
      style={
        count > 1
          ? { gridTemplateColumns: `repeat(${count}, minmax(140px, 1fr))`, marginBottom: 0 }
          : undefined
      }
    >
      {children}
    </dl>
  );
}

export function MetadataListItem({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

/* ------------------------------------------------------------ tab lists */

type TabsContextValue = { value?: string; onChange?: (value: string) => void };
const TabsContext = createContext<TabsContextValue>({});

export function TabList({
  value,
  onChange,
  hasDivider,
  children,
  label,
  size = "md",
}: {
  value?: string;
  onChange?: (value: string) => void;
  hasDivider?: boolean;
  children: ReactNode;
  label?: string;
  size?: "sm" | "md";
}) {
  return (
    <TabsContext.Provider value={{ value, onChange }}>
      <div
        className={`seg ${size === "sm" ? "seg-sm" : ""} ${hasDivider ? "seg-divided" : ""}`}
        role="tablist"
        aria-label={label}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export function Tab({ label, value }: { label?: string; value: string }) {
  const ctx = useContext(TabsContext);
  return (
    <button
      type="button"
      role="tab"
      aria-selected={ctx.value === value}
      onClick={() => ctx.onChange?.(value)}
    >
      {label ?? value}
    </button>
  );
}

export function SegmentedControl({
  value,
  onChange,
  children,
  label,
  size = "md",
}: {
  value?: string;
  onChange: (value: string) => void;
  children: ReactNode;
  label?: string;
  size?: "sm" | "md";
}) {
  return (
    <TabsContext.Provider value={{ value, onChange }}>
      <div className={`seg ${size === "sm" ? "seg-sm" : ""}`} role="group" aria-label={label}>
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export function SegmentedControlItem({ label, value }: { label?: string; value: string }) {
  const ctx = useContext(TabsContext);
  return (
    <button
      type="button"
      aria-pressed={ctx.value === value}
      onClick={() => ctx.onChange?.(value)}
    >
      {label ?? value}
    </button>
  );
}

/* -------------------------------------------------------------- stepper */

type StepperContextValue = {
  activeStep?: number;
  onStepClick?: (index: number) => void;
};
const StepperContext = createContext<StepperContextValue>({});

export function Stepper({
  activeStep = 0,
  onStepClick,
  children,
  label,
}: {
  activeStep?: number;
  onStepClick?: (index: number) => void;
  children: ReactNode;
  label?: string;
  orientation?: string;
  density?: string;
  indicatorPosition?: string;
}) {
  return (
    <StepperContext.Provider value={{ activeStep, onStepClick }}>
      <div className="steps-w" role="list" aria-label={label}>
        {children}
      </div>
    </StepperContext.Provider>
  );
}

export function Step({
  step,
  label,
  status,
}: {
  step: number;
  label: string;
  status?: "error" | "warning" | undefined;
}) {
  const ctx = useContext(StepperContext);
  const isActive = ctx.activeStep === step;
  const isDone = (ctx.activeStep ?? 0) > step;
  const state = isActive ? "cur" : isDone ? "done" : "todo";
  return (
    <>
      <button
        type="button"
        className={`sw ${state}`}
        onClick={() => ctx.onStepClick?.(step)}
        aria-current={isActive ? "step" : undefined}
      >
        <i>{isDone ? "✓" : step + 1}</i>
        <span>{label}</span>
        {status === "error" ? <span className="chip err">erreur</span> : null}
      </button>
      <span className="sw-line" aria-hidden="true" />
    </>
  );
}

/* ------------------------------------------------------------- progress */

export function ProgressBar({
  label,
  isLabelHidden,
  value = 0,
  max = 100,
  hasValueLabel,
}: {
  label?: string;
  isLabelHidden?: boolean;
  value?: number;
  max?: number;
  hasValueLabel?: boolean;
}) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="stack gap-1" role="progressbar" aria-valuenow={percent} aria-label={label}>
      {label && !isLabelHidden ? <span className="small">{label}</span> : null}
      <span className="bar" style={{ width: "100%" }}>
        <span style={{ width: `${percent}%` }} />
      </span>
      {hasValueLabel ? <span className="mono">{percent}%</span> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- code */

export function Code({ children }: { children: ReactNode }) {
  return <code>{children}</code>;
}

export function CodeBlock({
  code,
  title,
  hasCopyButton,
  maxHeight = 480,
  language,
  width = "100%",
}: {
  code: string;
  language?: string;
  title?: ReactNode;
  hasCopyButton?: boolean;
  width?: string;
  maxHeight?: number;
}) {
  const { copy, isCopied } = useClipboard({ announce: "Copié" });
  return (
    <div className="codeblock" style={{ width }}>
      {title || hasCopyButton ? (
        <div className="between codeblock-head">
          <span className="mono">{title ?? language}</span>
          {hasCopyButton ? (
            <Button
              label={isCopied ? "Copié" : "Copier"}
              variant="ghost"
              size="sm"
              clickAction={() => void copy(code)}
            />
          ) : null}
        </div>
      ) : null}
      <pre style={{ maxHeight }} tabIndex={0}>
        {code}
      </pre>
    </div>
  );
}

/* --------------------------------------------------------------- icons */

type IconComponentType = (props: {
  width?: number;
  height?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) => ReactNode;

export function Icon({
  icon: IconComponent,
  size = "sm",
  color = "inherit",
}: {
  icon: IconComponentType;
  size?: "xs" | "sm" | "md" | "lg";
  color?: "inherit" | "secondary" | "primary";
}) {
  const px = size === "xs" ? 14 : size === "sm" ? 16 : size === "md" ? 20 : 24;
  const colorClass = color === "secondary" ? "faint" : color === "primary" ? "" : "muted";
  return <IconComponent width={px} height={px} className={colorClass} aria-hidden="true" />;
}

/* -------------------------------------------------------------- footer */

export function LayoutFooter({ children }: { children: ReactNode }) {
  return <div className="detail-foot">{children}</div>;
}

/* --------------------------------------------------------- toast/clip */

type ToastOptions = { body: string; uniqueID?: string; type?: string };

function pushToast(body: string) {
  if (typeof document === "undefined") return;
  const node = document.createElement("div");
  node.className = "toast show";
  node.setAttribute("role", "status");
  node.textContent = body;
  document.body.appendChild(node);
  window.setTimeout(() => {
    node.classList.remove("show");
    window.setTimeout(() => node.remove(), 500);
  }, 3200);
}

/** Imperative toast: the same call shape the screens already use. */
export function useToast() {
  return useCallback((options: ToastOptions | string) => {
    pushToast(typeof options === "string" ? options : options.body);
  }, []);
}

export function useClipboard(_options?: { announce?: string }) {
  const [isCopied, setIsCopied] = useState(false);
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2000);
      return true;
    } catch {
      return false;
    }
  }, []);
  return { copy, isCopied };
}
