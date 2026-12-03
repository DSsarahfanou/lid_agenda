"use client";

import type {
  ComponentPropsWithRef,
  CSSProperties,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useEffect } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-lid-blue text-white shadow-sm shadow-lid-blue/25 hover:bg-lid-blue-dark active:translate-y-px",
  secondary:
    "border border-lid-ink/12 bg-white text-lid-ink hover:border-lid-blue/40 hover:text-lid-blue",
  ghost: "text-lid-ink hover:bg-lid-blue-soft hover:text-lid-blue",
  danger:
    "border border-lid-red/25 bg-white text-lid-red hover:bg-lid-red/5",
  quiet: "bg-lid-ink/[0.045] text-lid-ink hover:bg-lid-ink/[0.08]",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2 px-6 text-[15px]",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  loading = false,
  children,
  disabled,
  ...props
}: ComponentPropsWithRef<"button"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lid-blue/30 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/25 border-t-current"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`lid-card ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lid-muted">
        {label}
      </span>
      {children}
      {error ? (
        <span className="text-xs font-medium text-lid-red">{error}</span>
      ) : hint ? (
        <span className="text-xs text-lid-muted/90">{hint}</span>
      ) : null}
    </label>
  );
}

const CONTROLS =
  "w-full rounded-lg border border-lid-ink/12 bg-white px-3 text-sm text-lid-ink placeholder:text-lid-muted/60 transition-colors hover:border-lid-ink/25 disabled:cursor-not-allowed disabled:bg-lid-ink/[0.03] disabled:text-lid-muted";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-10 ${CONTROLS} ${className}`}
      {...props}
    />
  );
}

export function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-10 cursor-pointer ${CONTROLS} ${className}`}
      {...props}
    />
  );
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`py-2 leading-relaxed ${CONTROLS} ${className}`}
      {...props}
    />
  );
}

export function Badge({
  children,
  color,
  className = "",
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${className}`}
      style={
        color
          ? {
              backgroundColor: `${color}12`,
              color,
              border: `1px solid ${color}2e`,
            }
          : {
              backgroundColor: "rgba(24,35,56,0.05)",
              color: "#667085",
              border: "1px solid rgba(24,35,56,0.08)",
            }
      }
    >
      {children}
    </span>
  );
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div
      className="flex items-center gap-3 py-6 text-sm text-lid-muted"
      role="status"
    >
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-lid-blue/20 border-t-lid-blue" />
      {label}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <span
      className={`block animate-pulse rounded-lg bg-lid-ink/[0.07] ${className}`}
      aria-hidden="true"
    />
  );
}

export function EmptyState({
  title,
  children,
  icon = "✦",
  action,
}: {
  title: string;
  children?: ReactNode;
  icon?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-lid-ink/15 bg-white/45 px-6 py-10 text-center">
      <span
        className="grid h-11 w-11 place-items-center rounded-full bg-lid-blue-soft text-lg text-lid-blue"
        aria-hidden="true"
      >
        {icon}
      </span>
      <p className="mt-3 text-sm font-semibold text-lid-ink">{title}</p>
      {children ? (
        <div className="mt-1 max-w-sm text-sm leading-relaxed text-lid-muted">
          {children}
        </div>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="lid-no-print fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-lid-ink/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`lid-scale relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-2xl bg-lid-cream shadow-2xl sm:rounded-2xl ${
          wide ? "sm:max-w-3xl" : "sm:max-w-xl"
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-lid-ink/10 bg-white px-5 py-4">
          <div>
            <h2 className="text-xl font-semibold leading-tight">{title}</h2>
            {description ? (
              <p className="mt-0.5 text-sm text-lid-muted">{description}</p>
            ) : null}
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xl leading-none text-lid-muted transition-colors hover:bg-lid-ink/5 hover:text-lid-ink"
            aria-label="Fermer"
            type="button"
          >
            ×
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  color,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  color?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="lid-card relative overflow-hidden p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lid-muted">
          {label}
        </p>
        {icon ? (
          <span
            className="grid h-7 w-7 place-items-center rounded-lg text-sm"
            style={{
              backgroundColor: color ? `${color}14` : "rgba(10,58,154,0.08)",
              color: color ?? "#0a3a9a",
            }}
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p
        className="mt-1.5 font-display text-[26px] leading-none font-semibold tabular-nums tracking-tight"
        style={color ? { color } : undefined}
      >
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-xs text-lid-muted">{hint}</p> : null}
      {color ? (
        <span
          className="absolute inset-x-0 bottom-0 h-[3px]"
          style={{ backgroundColor: color }}
        />
      ) : null}
    </div>
  );
}

export function ProgressBar({
  value,
  color = "#0a3a9a",
  className = "",
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`h-1.5 overflow-hidden rounded-full bg-lid-ink/10 ${className}`}
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${safe}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div
      className="inline-flex rounded-lg border border-lid-ink/10 bg-lid-ink/[0.04] p-0.5"
      role="tablist"
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            value === option.value
              ? "bg-white text-lid-blue shadow-sm"
              : "text-lid-muted hover:text-lid-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-lid-blue">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-0.5 text-[28px] leading-tight font-semibold sm:text-[32px]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-lid-muted">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="lid-no-print flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

export function SectionTitle({
  title,
  action,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-3 flex items-center justify-between gap-3 ${className}`}>
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
        {title}
      </h2>
      {action}
    </div>
  );
}

export function Avatar({
  name,
  src,
  size = 36,
}: {
  name: string;
  src?: string | null;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-lid-blue text-xs font-bold text-white"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {initials || "LiD"}
    </span>
  );
}
