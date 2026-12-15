"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useToday } from "@/lib/clock";
import { useAppState } from "@/lib/store";
import { showOverlay, showProjectForm } from "@/lib/ui";
import { Icon, type IconName } from "./icon";
import { ProjectDot } from "./task-meta";

export const PAGES: { href: string; label: string; icon: IconName; key: string }[] = [
  { href: "/", label: "Today", icon: "today", key: "t" },
  { href: "/upcoming", label: "Upcoming", icon: "upcoming", key: "u" },
  { href: "/board", label: "Board", icon: "board", key: "b" },
  { href: "/calendar", label: "Calendar", icon: "calendar", key: "c" },
  { href: "/insights", label: "Insights", icon: "insights", key: "i" },
  { href: "/settings", label: "Settings", icon: "settings", key: "s" },
];

const item = (active: boolean) =>
  `flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm ${active ? "bg-accent-soft font-medium text-ink" : "text-muted hover:bg-raised hover:text-ink"}`;

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-6 place-items-center rounded-full bg-accent text-accent-ink">
        <Icon name="check" size={15} />
      </span>
      Taskflow
    </span>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const state = useAppState();
  const today = useToday();
  const open = state?.tasks.filter((t) => t.status !== "done") ?? [];
  const dueNow = open.filter((t) => t.due && t.due <= today).length;

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      <div className="px-2.5">
        <Logo />
      </div>
      <button
        type="button"
        onClick={() => showOverlay("palette")}
        className="flex min-h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm text-faint hover:text-ink"
      >
        <Icon name="search" size={16} />
        Search
        <span className="kbd ml-auto">Ctrl K</span>
      </button>
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} onClick={onNavigate} aria-current={path === p.href ? "page" : undefined} className={item(path === p.href)}>
            <Icon name={p.icon} />
            {p.label}
            {p.href === "/" && dueNow > 0 && <span className="ml-auto tabular-nums text-faint">{dueNow}</span>}
          </Link>
        ))}
      </nav>
      <nav aria-label="Projects">
        <div className="mb-1 flex items-center justify-between pl-2.5">
          <h2 className="text-[13px] font-medium text-faint">Projects</h2>
          <button type="button" className="icon-btn" aria-label="New project" title="New project" onClick={() => showProjectForm()}>
            <Icon name="plus" size={16} />
          </button>
        </div>
        {state?.projects.map((p) => {
          const href = `/projects/${p.id}`;
          const count = open.filter((t) => t.projectId === p.id).length;
          return (
            <Link key={p.id} href={href} onClick={onNavigate} aria-current={path === href ? "page" : undefined} className={item(path === href)}>
              <span className="grid w-[18px] place-items-center">
                <ProjectDot color={p.color} size={9} />
              </span>
              <span className="min-w-0 truncate">{p.name}</span>
              {count > 0 && <span className="ml-auto tabular-nums text-faint">{count}</span>}
            </Link>
          );
        })}
        {state?.projects.length === 0 && <p className="px-2.5 text-[13px] text-faint">Type #name when adding a task to create one.</p>}
      </nav>
    </div>
  );
}

export function BottomNav() {
  const path = usePathname();
  const tab = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px]";
  const inMenu = !PAGES.slice(0, 4).some((p) => p.href === path);
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      {PAGES.slice(0, 4).map((p) => (
        <Link key={p.href} href={p.href} aria-current={path === p.href ? "page" : undefined} className={`${tab} ${path === p.href ? "font-medium text-accent" : "text-muted"}`}>
          <Icon name={p.icon} size={20} />
          {p.label}
        </Link>
      ))}
      <button type="button" className={`${tab} ${inMenu ? "font-medium text-accent" : "text-muted"}`} onClick={() => showOverlay("menu")}>
        <Icon name="menu" size={20} />
        More
      </button>
    </nav>
  );
}
