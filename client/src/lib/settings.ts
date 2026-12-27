import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice still works for this visit.
  }
}

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const showMotion = () => {
  root.dataset.motion = calm.matches ? "off" : "on";
  listeners.forEach((fn) => fn());
};
showMotion();
calm.addEventListener("change", showMotion);

export const isMoving = () => !calm.matches;
export const isNight = () => root.dataset.time === "night";
export function toggleNight() {
  root.dataset.time = isNight() ? "day" : "night";
  save("theme", isNight() ? "night" : "day");
  listeners.forEach((fn) => fn());
}

/** False when the visitor asks for less movement in their system settings. */
export const useMoving = () => useSyncExternalStore(subscribe, isMoving);
export const useNight = () => useSyncExternalStore(subscribe, isNight);
