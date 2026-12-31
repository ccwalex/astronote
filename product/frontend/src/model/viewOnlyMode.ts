export const VIEW_ONLY_STORAGE_KEY = 'astronote_view_only';
export const VIEW_ONLY_MEDIA_QUERY = '(max-width: 768px)';

const TRUTHY_VIEW_VALUES = new Set(['1', 'true', 'yes']);
const FALSY_VIEW_VALUES = new Set(['0', 'false', 'no']);

/** Parse `view` query param; null when absent or unrecognized. */
export function parseViewOnlyFromSearch(search: string): boolean | null {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (!params.has('view')) return null;
  const value = (params.get('view') ?? '').trim().toLowerCase();
  if (TRUTHY_VIEW_VALUES.has(value)) return true;
  if (FALSY_VIEW_VALUES.has(value)) return false;
  return null;
}

export function readViewOnlyPreference(): boolean | null {
  try {
    const raw = localStorage.getItem(VIEW_ONLY_STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
    return null;
  } catch {
    return null;
  }
}

export function writeViewOnlyPreference(on: boolean): void {
  try {
    localStorage.setItem(VIEW_ONLY_STORAGE_KEY, on ? '1' : '0');
  } catch {
    // ignore quota / private mode
  }
}

export function deriveViewOnlyMode(inputs: {
  urlOverride: boolean | null;
  stored: boolean | null;
  prefersNarrowViewport: boolean;
}): boolean {
  if (inputs.urlOverride !== null) return inputs.urlOverride;
  if (inputs.stored !== null) return inputs.stored;
  return inputs.prefersNarrowViewport;
}

/** Keep URL in sync when the user toggles (no reload). */
export function syncViewOnlyToUrl(on: boolean): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('view', on ? '1' : '0');
  window.history.replaceState(window.history.state, '', url.toString());
}

export function prefersNarrowViewportClient(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(VIEW_ONLY_MEDIA_QUERY).matches;
}