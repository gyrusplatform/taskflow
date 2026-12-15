"use client";

import { createValue } from "./external.ts";

export type Overlay = "palette" | "add" | "shortcuts" | "menu" | "project" | null;

export interface Toast {
  id: number;
  text: string;
  undo?: () => void;
}

const overlay = createValue<Overlay>(null);
const openTask = createValue<string | null>(null);
const editingProject = createValue<string | null>(null);
const toast = createValue<Toast | null>(null);
let toastId = 0;

export const useOverlay = overlay.useValue;
export const useOpenTask = openTask.useValue;
export const useEditingProject = editingProject.useValue;
export const useToast = toast.useValue;

export const anyOverlayOpen = () => overlay.get() !== null || openTask.get() !== null;

export function showOverlay(next: Overlay) {
  overlay.set(next);
}
/** Opens the project form; no id means a new project. */
export function showProjectForm(id: string | null = null) {
  editingProject.set(id);
  overlay.set("project");
}
export function showTask(id: string | null) {
  if (id) overlay.set(null);
  openTask.set(id);
}
export function showToast(text: string, undo?: () => void) {
  toast.set({ id: ++toastId, text, undo });
}
export function hideToast(id: number) {
  if (toast.get()?.id === id) toast.set(null);
}
