"use client";

import { useSyncExternalStore } from "react";
import { toKey } from "./dates.ts";

function every(ms: number) {
  return (fn: () => void) => {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  };
}
const eachSecond = every(1000);
const eachHalfMinute = every(30_000);
const toSecond = () => Math.floor(Date.now() / 1000) * 1000;
const toMinute = () => Math.floor(Date.now() / 60_000) * 60_000;
const onServer = () => 0;

/** Current time to the second, as epoch ms. */
export const useSecond = () => useSyncExternalStore(eachSecond, toSecond, onServer);
/** Current time to the minute, as epoch ms. */
export const useMinute = () => useSyncExternalStore(eachHalfMinute, toMinute, onServer);
/** Today's local date. Rolls over at midnight without a reload. */
export const useToday = () => toKey(new Date(useMinute()));
