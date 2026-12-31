import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  VIEW_ONLY_MEDIA_QUERY,
  deriveViewOnlyMode,
  parseViewOnlyFromSearch,
  prefersNarrowViewportClient,
  readViewOnlyPreference,
  syncViewOnlyToUrl,
  writeViewOnlyPreference,
} from './viewOnlyMode';

function computeViewOnly(): boolean {
  return deriveViewOnlyMode({
    urlOverride: parseViewOnlyFromSearch(window.location.search),
    stored: readViewOnlyPreference(),
    prefersNarrowViewport: prefersNarrowViewportClient(),
  });
}

export function useViewOnlyMode(): {
  viewOnly: boolean;
  viewOnlyRef: MutableRefObject<boolean>;
  setViewOnlyEnabled: (on: boolean) => void;
} {
  const [viewOnly, setViewOnly] = useState(() =>
    typeof window !== 'undefined' ? computeViewOnly() : false
  );
  const viewOnlyRef = useRef(viewOnly);
  viewOnlyRef.current = viewOnly;

  useEffect(() => {
    const mq = window.matchMedia(VIEW_ONLY_MEDIA_QUERY);
    const refresh = () => setViewOnly(computeViewOnly());
    refresh();
    mq.addEventListener('change', refresh);
    window.addEventListener('popstate', refresh);
    return () => {
      mq.removeEventListener('change', refresh);
      window.removeEventListener('popstate', refresh);
    };
  }, []);

  const setViewOnlyEnabled = useCallback((on: boolean) => {
    writeViewOnlyPreference(on);
    syncViewOnlyToUrl(on);
    setViewOnly(on);
  }, []);

  return { viewOnly, viewOnlyRef, setViewOnlyEnabled };
}