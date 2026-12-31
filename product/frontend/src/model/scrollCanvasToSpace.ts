import type { Space } from '../types';

export function getAbsoluteSpaceRawPosition(
  spaces: Record<string, Space>,
  space: Space
): { x: number; y: number } {
  let x = space.x;
  let y = space.y;
  let currentParentId = space.parent_space_id;
  const visited = new Set<string>();

  while (currentParentId && !visited.has(currentParentId)) {
    visited.add(currentParentId);
    const parent = spaces[currentParentId];
    if (!parent) break;
    x += parent.x;
    y += parent.y;
    currentParentId = parent.parent_space_id;
  }

  return { x, y };
}

export function spaceVisualBounds(
  spaces: Record<string, Space>,
  spaceId: string,
  canvasOffsetX: number,
  canvasOffsetY: number
): { x: number; y: number; width: number; height: number } | null {
  const space = spaces[spaceId];
  if (!space) return null;
  const raw = getAbsoluteSpaceRawPosition(spaces, space);
  const scaleX = Math.abs(space.scale_x ?? 1);
  const scaleY = Math.abs(space.scale_y ?? 1);
  return {
    x: raw.x + canvasOffsetX,
    y: raw.y + canvasOffsetY,
    width: space.width * scaleX,
    height: space.height * scaleY,
  };
}

/** Center `spaceId` in the scroll container (world coords × zoom). */
export function scrollCanvasToSpace(params: {
  container: HTMLElement;
  spaces: Record<string, Space>;
  spaceId: string;
  zoom: number;
  canvasOffsetX: number;
  canvasOffsetY: number;
}): boolean {
  const bounds = spaceVisualBounds(
    params.spaces,
    params.spaceId,
    params.canvasOffsetX,
    params.canvasOffsetY
  );
  if (!bounds) return false;

  const zoom = Math.max(0.001, params.zoom);
  const viewW = Math.max(1, params.container.clientWidth);
  const viewH = Math.max(1, params.container.clientHeight);
  const centerX = (bounds.x + bounds.width / 2) * zoom;
  const centerY = (bounds.y + bounds.height / 2) * zoom;
  const maxScrollLeft = Math.max(0, params.container.scrollWidth - viewW);
  const maxScrollTop = Math.max(0, params.container.scrollHeight - viewH);

  params.container.scrollLeft = Math.min(maxScrollLeft, Math.max(0, centerX - viewW / 2));
  params.container.scrollTop = Math.min(maxScrollTop, Math.max(0, centerY - viewH / 2));
  return true;
}