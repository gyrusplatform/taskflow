import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";

export function PageHeader({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight break-words">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </header>
  );
}

export function Section({
  title,
  count,
  tone,
  action,
  children,
}: {
  title: string;
  count?: number;
  tone?: "danger";
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-7">
      <div className="mb-1 flex min-h-9 items-center gap-2 border-b border-line">
        <h2 className={`text-sm font-semibold ${tone === "danger" ? "text-danger" : ""}`}>{title}</h2>
        {count !== undefined && <span className="text-sm tabular-nums text-faint">{count}</span>}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-3 text-accent">
        <Icon name={icon} size={28} />
      </span>
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}

/** Shown until the browser's saved data is available. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="motion-safe:animate-pulse">
      <div className="h-8 w-40 rounded-lg bg-raised" />
      <div className="mt-3 h-4 w-56 rounded bg-raised" />
      <div className="mt-8 h-12 rounded-xl bg-raised" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="mt-4 h-9 rounded-lg bg-raised" />
      ))}
    </div>
  );
}
