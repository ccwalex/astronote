/**
 * Node harness for inline SVG snapshot parsing and sanitization.
 * Run: npm run test:inline-svg-snapshot --prefix product/frontend
 */

import { DOMParser as LinkedomDOMParser } from 'linkedom';

if (typeof globalThis.DOMParser === 'undefined') {
  (globalThis as unknown as { DOMParser: typeof DOMParser }).DOMParser =
    LinkedomDOMParser as unknown as typeof DOMParser;
}

const {
  isConvertedGroupSnapshot,
  parseInlineSvgSnapshot,
  sanitizeLeftoverVectorMarkup
} = await import('./inlineSvgSnapshot.ts');

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(msg);
}

assert(isConvertedGroupSnapshot({
  id: 'a',
  kind: 'image',
  path: 'x.svg',
  filename: 'group_snapshot_space_1.svg',
  content: null,
  mime_type: 'image/svg+xml',
  metadata: {}
}), 'group_snapshot_ filename should qualify');

assert(isConvertedGroupSnapshot({
  id: 'a',
  kind: 'image',
  path: 'x.svg',
  filename: 'icon.svg',
  content: null,
  mime_type: 'image/svg+xml',
  metadata: { snapshot_kind: 'group_space_clone' }
}), 'snapshot_kind metadata should qualify');

assert(!isConvertedGroupSnapshot({
  id: 'a',
  kind: 'image',
  path: 'x.svg',
  filename: 'uploaded.svg',
  content: null,
  mime_type: 'image/svg+xml',
  metadata: {}
}), 'generic uploaded SVG should not qualify');

const converterLike = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <image width="100%" height="100%" href="data:image/png;base64,iVBORw0KGgo=" />
  <image x="10" y="20" width="80" height="60" href="/api/assets/asset_child" />
  <rect x="5" y="5" width="50" height="30" fill="#ffffff" />
  <g transform="matrix(1 0 0 1 0 0)">
    <text x="12" y="40" font-size="14" font-family="sans-serif" fill="#000">Hello</text>
  </g>
</svg>`;

const parsed = parseInlineSvgSnapshot(converterLike);
assert(parsed !== null, 'converter-like SVG should parse');
assert(parsed!.images.length === 2, 'two paintable images should hoist');
assert(parsed!.images[0].fullFrame, 'full-frame base image');
assert(parsed!.vectorMarkup.includes('<rect'), 'rect overlay kept');
assert(parsed!.vectorMarkup.includes('<text'), 'text overlay kept');
assert(parsed!.vectorMarkup.includes('Hello'), 'text content kept');
assert(parsed!.vectorMarkup.includes('<g'), 'matrix group kept');

const maliciousLeftover = `
  <rect x="0" y="0" width="1" height="1" fill="red" onload="alert(1)" />
  <script>alert(1)</script>
  <foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><img onerror="alert(1)" /></body></foreignObject>
  <use href="#x" />
  <text x="1" y="2">safe</text>
`;

const sanitized = sanitizeLeftoverVectorMarkup(maliciousLeftover);
assert(!sanitized.includes('script'), 'script stripped');
assert(!sanitized.includes('foreignObject'), 'foreignObject stripped');
assert(!sanitized.includes('onload'), 'event attrs stripped');
assert(!sanitized.includes('<use'), 'use stripped');
assert(sanitized.includes('safe'), 'safe text kept');

const maliciousSnapshot = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
  <image width="100%" height="100%" href="data:image/png;base64,iVBORw0KGgo=" />
  <foreignObject width="100" height="100"><body xmlns="http://www.w3.org/1999/xhtml">x</body></foreignObject>
  <text x="1" y="10" font-size="12" fill="#000">caption</text>
</svg>`;

const parsedMalicious = parseInlineSvgSnapshot(maliciousSnapshot);
assert(parsedMalicious !== null, 'malicious snapshot still parses images');
assert(parsedMalicious!.images.length === 1, 'one image layer');
assert(!parsedMalicious!.vectorMarkup.includes('foreignObject'), 'foreignObject removed from vector');
assert(parsedMalicious!.vectorMarkup.includes('caption'), 'caption text preserved');

console.log('inlineSvgSnapshot.test.ts: OK');