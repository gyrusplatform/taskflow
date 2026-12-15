import { useSyncExternalStore } from "react";

/** A tiny observable value, readable from React with `use()`. */
export function createValue<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  };
  const get = () => value;
  return {
    get,
    set(next: T) {
      value = next;
      listeners.forEach((fn) => fn());
    },
    useValue: () => useSyncExternalStore(subscribe, get, () => initial),
  };
}
