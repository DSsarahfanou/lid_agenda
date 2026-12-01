"use client";

import type {
  ButtonHTMLAttributes,
  CSSProperties,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useEffect } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-lid-iu text-white hover:bg-[#9d2655] shadow-sm disabled:opacity-50",
  secondary:
    "bg-white text-lid-ink border border-black/10 hover:border-black/25 disabled:opacity-50",
  ghost: "text-lid-ink hover:bg-black/5 disabled:opacity-50",
  danger:
    "bg-white text-red-700 border border-red-200 hover:bg-red-50 disabled:opacity-50",
  quiet: "bg-black/[0.04] text-lid-ink hover:bg-black/[0.08] disabled:opacity-50",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md";
}) {
  const sizing = size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm";
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors ${sizing} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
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
    <div className={`lid-card p-5 ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-wide text-black/50">
        {label}
      </span>
      {children}
      {hint ? <span className="text-xs text-black/45">{hint}</span> : null}
    </label>
  );
}

const CONTROLS =
  "w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-lid-ink placeholder:text-black/35";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CONTROLS} ${className}`} {...props} />;
}

export function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${CONTROLS} ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${CONTROLS} ${className}`} {...props} />;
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
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${className}`}
      style={
        color
          ? { backgroundColor: `${color}14`, color, border: `1px solid ${color}33` }
          : undefined
      }
    >
      {children}
    </span>
  );
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-black/50">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/15 border-t-lid-iu" />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-black/15 bg-white/40 px-6 py-10 text-center">
      <p className="text-sm font-semibold text-black/70">{title}</p>
      {children ? (
        <div className="mt-1 text-sm text-black/45">{children}</div>
      ) : null}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-6">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`lid-fade relative w-full ${wide ? "max-w-3xl" : "max-w-xl"} max-h-[92vh] overflow-y-auto rounded-t-2xl bg-lid-paper p-5 shadow-xl sm:rounded-2xl`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xl leading-none text-black/40 hover:bg-black/5"
            aria-label="Fermer"
            type="button"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  color,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  color?: string;
}) {
  return (
    <div className="lid-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-black/45">
        {label}
      </p>
      <p
        className="mt-1 text-2xl font-semibold tabular-nums"
        style={color ? { color } : undefined}
      >
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-xs text-black/40">{hint}</p> : null}
    </div>
  );
}
