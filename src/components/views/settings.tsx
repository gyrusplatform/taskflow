"use client";

import { useRef, useState, type ReactNode } from "react";
import { toKey } from "@/lib/dates";
import { sampleState } from "@/lib/sample-data";
import { getState, replaceState, useAppState } from "@/lib/store";
import { setTheme, useTheme, type Theme } from "@/lib/theme";
import { EMPTY_STATE } from "@/lib/types";
import { showOverlay, showToast } from "@/lib/ui";
import { readState } from "@/lib/validate";

const THEMES: [Theme, string][] = [
  ["system", "System"],
  ["light", "Light"],
  ["dark", "Dark"],
];

function Row({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3.5 last:border-0">
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{note}</p>
      </div>
      {children}
    </div>
  );
}

function exportData() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(getState(), null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `taskflow-${toKey(new Date())}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importData(file: File) {
  try {
    const next = readState(JSON.parse(await file.text()));
    if (next) return replaceState(next, `Imported ${next.tasks.length} tasks`);
  } catch {}
  showToast("That file is not a Taskflow backup. Nothing was changed.");
}

export function SettingsView() {
  const theme = useTheme();
  const count = useAppState()?.tasks.length ?? 0;
  const file = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <section className="card px-5 py-1.5">
        <Row title="Theme" note="System follows your device">
          <div role="group" aria-label="Theme" className="flex rounded-lg bg-raised p-0.5">
            {THEMES.map(([value, name]) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
                className={`min-h-8 rounded-md px-3 text-sm ${theme === value ? "bg-surface font-medium shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {name}
              </button>
            ))}
          </div>
        </Row>
        <Row title="Keyboard shortcuts" note="Work faster without the mouse">
          <button type="button" className="btn" onClick={() => showOverlay("shortcuts")}>
            View shortcuts
          </button>
        </Row>
      </section>

      <h2 className="mb-2 mt-8 font-semibold">Your data</h2>
      <section className="card px-5 py-1.5">
        <Row title="Backup" note="Tasks are saved in this browser only. Export a copy to keep or move them.">
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={exportData}>
              Export
            </button>
            <button type="button" className="btn" onClick={() => file.current?.click()}>
              Import
            </button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              aria-label="Backup file"
              className="hidden"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                e.target.value = "";
                if (chosen) void importData(chosen);
              }}
            />
          </div>
        </Row>
        <Row title="Sample data" note="Replaces what is here with a realistic example">
          <button type="button" className="btn" onClick={() => replaceState(sampleState(new Date()), "Sample data loaded")}>
            Load sample data
          </button>
        </Row>
        <Row title="Clear everything" note={`Removes ${count} ${count === 1 ? "task" : "tasks"}, all projects and focus history`}>
          {confirming ? (
            <div className="flex gap-2">
              <button type="button" className="btn" onClick={() => setConfirming(false)}>
                Keep it
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setConfirming(false);
                  replaceState(EMPTY_STATE, "Everything cleared");
                }}
              >
                Yes, clear
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
              Clear data
            </button>
          )}
        </Row>
      </section>
    </>
  );
}
