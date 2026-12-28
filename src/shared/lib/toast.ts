import { createStore } from './storage';

export interface ToastState {
  id: number;
  message: string;
  visible: boolean;
}

export const toastStore = createStore<ToastState>({ id: 0, message: '', visible: false });

let timer: ReturnType<typeof setTimeout> | undefined;

/** Show a short message at the bottom of the screen. Safe to call from anywhere in the browser. */
export function showToast(message: string): void {
  const prev = toastStore.get();
  toastStore.set({ id: prev.id + 1, message, visible: true });
  clearTimeout(timer);
  timer = setTimeout(() => toastStore.set((s) => ({ ...s, visible: false })), 2800);
}
