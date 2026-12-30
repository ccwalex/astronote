import { RefObject, useLayoutEffect, useState } from 'react';
import {
  intersectsViewportVertically,
  widthHandleLocalY
} from '../model/canvasHandlePlacement.ts';

const POSITION_EPSILON = 0.5;

export function useWidthHandlePlacement(params: {
  spaceRef: RefObject<HTMLDivElement>;
  originRef: RefObject<HTMLDivElement>;
  enabled: boolean;
  zoom: number;
  localX: number;
  localY: number;
  spaceHeight: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  margin: number;
}): number {
  const {
    spaceRef,
    originRef,
    enabled,
    zoom,
    localX,
    localY,
    spaceHeight,
    scaleX,
    scaleY,
    rotation,
    margin
  } = params;

  const [placedY, setPlacedY] = useState(localY);

  useLayoutEffect(() => {
    if (!enabled) {
      setPlacedY(localY);
      return;
    }

    const measure = () => {
      const spaceEl = spaceRef.current;
      const originEl = originRef.current;
      if (!spaceEl || !originEl) return;

      const scrollRoot = spaceEl.closest('[data-canvas-scroll-container="true"]') as HTMLElement | null;
      if (!scrollRoot) {
        setPlacedY(localY);
        return;
      }

      const viewportRect = scrollRoot.getBoundingClientRect();
      const originRect = originEl.getBoundingClientRect();
      const spaceRect = spaceEl.getBoundingClientRect();

      const safeZoom = Math.max(zoom, 0.001);
      const zoomScaleX = safeZoom * Math.abs(scaleX);
      const zoomScaleY = safeZoom * Math.abs(scaleY);

      const spaceVisible = intersectsViewportVertically(
        spaceRect.top,
        spaceRect.bottom,
        viewportRect.top,
        viewportRect.bottom
      );

      const nextY = widthHandleLocalY({
        preferredLocalY: localY,
        originClientY: originRect.top,
        localX,
        zoomScaleX,
        zoomScaleY,
        rotation,
        spaceHeightLocal: spaceHeight,
        viewportTop: viewportRect.top,
        viewportBottom: viewportRect.bottom,
        margin,
        spaceVisible
      });

      setPlacedY((prev) => (Math.abs(prev - nextY) > POSITION_EPSILON ? nextY : prev));
    };

    measure();

    const scrollRoot = spaceRef.current?.closest('[data-canvas-scroll-container="true"]');
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && spaceRef.current) {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(spaceRef.current);
      if (scrollRoot instanceof HTMLElement) {
        resizeObserver.observe(scrollRoot);
      }
    }

    return () => {
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
      resizeObserver?.disconnect();
    };
  }, [
    enabled,
    spaceRef,
    originRef,
    zoom,
    localX,
    localY,
    spaceHeight,
    scaleX,
    scaleY,
    rotation,
    margin
  ]);

  return enabled ? placedY : localY;
}