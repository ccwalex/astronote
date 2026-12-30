import assert from 'node:assert/strict';
import {
  intersectsViewportVertically,
  localToClientY,
  widthHandleLocalY
} from './canvasHandlePlacement.ts';

const margin = 22;

function baseParams(overrides: Partial<Parameters<typeof widthHandleLocalY>[0]> = {}) {
  return {
    preferredLocalY: 400,
    originClientY: 100,
    localX: 200,
    zoomScaleX: 1,
    zoomScaleY: 1,
    rotation: 0,
    spaceHeightLocal: 1000,
    viewportTop: 0,
    viewportBottom: 800,
    margin,
    spaceVisible: true,
    ...overrides
  };
}

// Preferred point already inside viewport — unchanged
assert.equal(widthHandleLocalY(baseParams()), 400);

// Tall space: 40% below fold — clamp to bottom band
{
  const y = widthHandleLocalY(
    baseParams({
      preferredLocalY: 2000,
      spaceHeightLocal: 5000,
      originClientY: 50
    })
  );
  const clientY = localToClientY(50, 200, y, 1, 1, 0);
  assert.equal(clientY, 800 - margin);
  assert.ok(y < 2000);
}

// Tall space scrolled: clamp toward top band
{
  const y = widthHandleLocalY(
    baseParams({
      preferredLocalY: 2000,
      spaceHeightLocal: 5000,
      originClientY: -3000
    })
  );
  const clientY = localToClientY(-3000, 200, y, 1, 1, 0);
  assert.equal(clientY, 0 + margin);
}

// 90° rotation — denominator ~0, keep preferred
assert.equal(
  widthHandleLocalY(baseParams({ rotation: Math.PI / 2, preferredLocalY: 123 })),
  123
);

// Space off-viewport vertically — keep preferred
assert.equal(
  widthHandleLocalY(
    baseParams({
      spaceVisible: false,
      preferredLocalY: 333
    })
  ),
  333
);

// Rotated space: clamp still lands in band
{
  const rotation = Math.PI / 6;
  const preferredLocalY = 900;
  const originClientY = 200;
  const y = widthHandleLocalY(
    baseParams({
      preferredLocalY,
      originClientY,
      rotation,
      zoomScaleX: 1.5,
      zoomScaleY: 1.5,
      localX: 180,
      spaceHeightLocal: 1200
    })
  );
  const preferredClient = localToClientY(
    originClientY,
    180,
    preferredLocalY,
    1.5,
    1.5,
    rotation
  );
  const clientY = localToClientY(originClientY, 180, y, 1.5, 1.5, rotation);
  if (preferredClient > 800 - margin || preferredClient < 0 + margin) {
    assert.ok(clientY >= 0 + margin - 0.01);
    assert.ok(clientY <= 800 - margin + 0.01);
  } else {
    assert.equal(y, preferredLocalY);
  }
}

assert.equal(intersectsViewportVertically(10, 50, 0, 100), true);
assert.equal(intersectsViewportVertically(200, 300, 0, 100), false);

console.log('canvasHandlePlacement.test.ts: ok');