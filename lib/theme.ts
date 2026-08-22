/**
 * Theme as an external store.
 *
 * The theme genuinely lives outside React — in localStorage and in the OS
 * colour-scheme preference — so `useSyncExternalStore` is the right tool.
 * Mirroring it into component state with an effect would mean rendering the
 * wrong theme first and correcting it, which is both a cascading render and a
 * visible flash.
 */

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "gatehouse-theme";

const listeners = new Set<() => void>();

function darkQuery(): MediaQueryList {
  return window.matchMedia("(prefers-color-scheme: dark)");
}

export function subscribeToTheme(onChange: () => void): () => void {
  listeners.add(onChange);
  const query = darkQuery();
  query.addEventListener("change", onChange);
  // Fires when another tab changes the preference.
  window.addEventListener("storage", onChange);

  return () => {
    listeners.delete(onChange);
    query.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function getThemeSnapshot(): Theme {
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return darkQuery().matches ? "dark" : "light";
}

/** No theme is knowable on the server, so the control renders a placeholder. */
export function getThemeServerSnapshot(): Theme | null {
  return null;
}

export function setTheme(next: Theme): void {
  localStorage.setItem(THEME_STORAGE_KEY, next);
  document.documentElement.setAttribute("data-theme", next);
  for (const listener of listeners) listener();
}
