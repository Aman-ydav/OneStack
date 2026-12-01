"use client";

import Link from "next/link";
import { forwardRef, useEffect, useRef, useState } from "react";
import { Loader2, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-[transform,background-color,border-color,color,opacity] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-accent/60 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50";
const sizes = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-sm" };
const variants = {
  primary: "bg-fg text-on-fg hover:bg-fg/85",
  secondary: "border border-fg/10 bg-bg text-fg hover:border-fg/25 hover:bg-fg/5",
  ghost: "text-fg2 hover:bg-fg/5 hover:text-fg",
  danger: "border border-rose-500/30 bg-rose-500/10 text-bad hover:bg-rose-500/20",
};

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { className, variant = "primary", size = "md", loading, disabled, children, ...props },
  ref,
) {
  return (
    <button ref={ref} disabled={disabled || loading} className={cn(base, sizes[size], variants[variant], className)} {...props}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

export function LinkButton({
  href,
  children,
  variant = "secondary",
  size = "md",
  className,
  ...rest
}: { href: string; children: React.ReactNode; variant?: BtnProps["variant"]; size?: BtnProps["size"]; className?: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const cls = cn(base, sizes[size], variants[variant ?? "secondary"], className);
  if (/^https?:/.test(href)) return <a href={href} className={cls} {...rest}>{children}</a>;
  return <Link href={href} className={cls} {...rest}>{children}</Link>;
}

/** Two-step destructive button: first click arms it ("Confirm?"), second within 3s fires. No browser confirm() dialogs. */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = "Confirm?",
  className,
  size = "sm",
  loading,
  ...rest
}: Omit<BtnProps, "onClick" | "variant"> & { onConfirm: () => void; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <Button
      type="button"
      size={size}
      variant={armed ? "danger" : "ghost"}
      loading={loading}
      className={cn(armed && "px-3", className)}
      onClick={() => {
        if (armed) {
          clearTimeout(t.current);
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
          t.current = setTimeout(() => setArmed(false), 3000);
        }
      }}
      {...rest}
    >
      {armed ? confirmLabel : children}
    </Button>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-fg/10 bg-bg px-3.5 text-sm text-fg outline-none transition placeholder:text-faint hover:border-fg/20 focus:border-accent/60 focus:ring-2 focus:ring-accent/15 aria-[invalid=true]:border-bad/60",
        className,
      )}
      {...props}
    />
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(
          "min-h-24 w-full rounded-xl border border-fg/10 bg-bg px-3.5 py-2.5 text-sm text-fg outline-none transition placeholder:text-faint hover:border-fg/20 focus:border-accent/60 focus:ring-2 focus:ring-accent/15",
          className,
        )}
        {...props}
      />
    );
  },
);

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-xl border border-fg/10 bg-bg px-3 text-sm text-fg outline-none transition hover:border-fg/20 focus:border-accent/60 focus:ring-2 focus:ring-accent/15",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("grid content-start gap-1.5", className)}>
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
      {error ? <span role="alert" className="text-[11px] text-bad">{error}</span> : hint && <span className="text-[11px] text-subtle">{hint}</span>}
    </label>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          type="button"
          key={o.id}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "rounded-lg border px-3.5 py-2 text-xs font-medium transition duration-200 active:translate-y-px",
            value === o.id
              ? "border-fg bg-fg text-on-fg"
              : "border-fg/10 bg-bg text-muted hover:border-fg/25 hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl border border-fg/10 bg-bg p-5 sm:p-6", className)}>{children}</div>;
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-sm text-bad">
      {children}
    </div>
  );
}

/** Friendly empty state: icon, one line, one call to action. */
export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-fg/15 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-fg/10 bg-panel text-muted">{icon}</span>
      <p className="font-medium text-fg">{title}</p>
      {text && <p className="max-w-sm text-sm text-subtle">{text}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

/** A load failure with an inline retry. Pair it with notify.error(e) where the request is made. */
export function LoadError({ onRetry, what = "this" }: { onRetry: () => void; what?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fg/10 bg-panel px-5 py-4">
      <p className="text-sm text-muted">We couldn&apos;t load {what}.</p>
      <Button size="sm" variant="secondary" onClick={onRetry}><RotateCw className="h-3.5 w-3.5" /> Retry</Button>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-fg/[0.05]", className)} />;
}
