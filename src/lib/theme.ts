"use client";

import { useSyncExternalStore } from "react";
import { THEME_EVENT as EVENT, THEME_KEY as KEY } from "./theme-script.ts";

export type Theme = "system" | "light" | "dark";

function read(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

function subscribe(fn: () => void) {
  addEventListener("storage", fn);
  addEventListener(EVENT, fn);
  return () => {
    removeEventListener("storage", fn);
    removeEventListener(EVENT, fn);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, read, () => "system" as Theme);

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  dispatchEvent(new Event(EVENT));
}
