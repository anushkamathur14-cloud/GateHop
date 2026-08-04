import * as React from "react";
import { cn } from "@/lib/utils";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      className={cn("text-sm font-medium text-slate-700", className)}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.ComponentProps<"span"> & {
  tone?: "neutral" | "demo" | "sponsored" | "community" | "official" | "warning" | "ok";
}) {
  const tones = {
    neutral: "bg-slate-200 text-slate-800",
    demo: "bg-amber-100 text-amber-950 border border-amber-300",
    sponsored: "bg-violet-100 text-violet-950 border border-violet-300",
    community: "bg-orange-100 text-orange-950 border border-orange-300",
    official: "bg-emerald-100 text-emerald-950 border border-emerald-300",
    warning: "bg-rose-100 text-rose-950 border border-rose-300",
    ok: "bg-teal-100 text-teal-950 border border-teal-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-sm backdrop-blur",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white/50 p-8 text-center">
      <p className="text-lg font-semibold text-slate-900">{title}</p>
      <p className="max-w-sm text-sm text-slate-600">{description}</p>
    </div>
  );
}

export function ErrorState({ title, description }: { title: string; description: string }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-950"
    >
      <p className="font-semibold">{title}</p>
      <p className="text-sm">{description}</p>
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 p-6 text-slate-700" role="status" aria-live="polite">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-sky-800 border-t-transparent" />
      <span>{label}</span>
    </div>
  );
}
