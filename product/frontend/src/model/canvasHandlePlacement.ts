/** Clamp width-resize handle local Y so it stays in the canvas scroll viewport. */

export type WidthHandleLocalYParams = {
  preferredLocalY: number;
  originClientY: number;
  localX: number;
  zoomScaleX: number;
  zoomScaleY: number;
  rotation: number;
  spaceHeightLocal: number;
  viewportTop: number;
  viewportBottom: number;
  margin: number;
  spaceVisible: boolean;
};

const ROTATION_DENOM_EPSILON = 1e-4;

/**
 * Maps space-local (lx, ly) to client Y for transform-origin top-left:
 * matrix(rotation) then scale, inside a parent scaled by zoom (folded into zoomScale*).
 */
export function localToClientY(
  originClientY: number,
  localX: number,
  localY: number,
  zoomScaleX: number,
  zoomScaleY: number,
  rotation: number
): number {
  const sin = Math.sin(rotation);
  const cos = Math.cos(rotation);
  return originClientY + zoomScaleX * localX * sin + zoomScaleY * localY * cos;
}

export function widthHandleLocalY(params: WidthHandleLocalYParams): number {
  const {
    preferredLocalY,
    originClientY,
    localX,
    zoomScaleX,
    zoomScaleY,
    rotation,
    spaceHeightLocal,
    viewportTop,
    viewportBottom,
    margin,
    spaceVisible
  } = params;

  if (!spaceVisible) {
    return preferredLocalY;
  }

  const cos = Math.cos(rotation);
  if (Math.abs(cos) < ROTATION_DENOM_EPSILON) {
    return preferredLocalY;
  }

  const denom = zoomScaleY * cos;
  if (Math.abs(denom) < ROTATION_DENOM_EPSILON) {
    return preferredLocalY;
  }

  const bandTop = viewportTop + margin;
  const bandBottom = viewportBottom - margin;
  if (bandBottom <= bandTop) {
    return preferredLocalY;
  }

  const preferredClientY = localToClientY(
    originClientY,
    localX,
    preferredLocalY,
    zoomScaleX,
    zoomScaleY,
    rotation
  );

  const clampedClientY = Math.min(bandBottom, Math.max(bandTop, preferredClientY));

  let localY =
    (clampedClientY - originClientY - zoomScaleX * localX * Math.sin(rotation)) / denom;

  localY = Math.min(spaceHeightLocal, Math.max(0, localY));
  return localY;
}

/** True when `rect` intersects the viewport vertically (with optional padding). */
export function intersectsViewportVertically(
  rectTop: number,
  rectBottom: number,
  viewportTop: number,
  viewportBottom: number,
  padding = 0
): boolean {
  const top = rectTop - padding;
  const bottom = rectBottom + padding;
  return top < viewportBottom && bottom > viewportTop;
}