import type { Asset } from '../types';

export type SnapshotImageLayer = {
  href: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fullFrame: boolean;
};

export type InlineSvgSnapshot = {
  viewBox: string;
  width: number;
  height: number;
  images: SnapshotImageLayer[];
  vectorMarkup: string;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

const ALLOWED_LEFTOVER_TAGS = new Set(['g', 'rect', 'text', 'tspan']);

const ALLOWED_LEFTOVER_ATTRS = new Set([
  'x',
  'y',
  'width',
  'height',
  'fill',
  'font-size',
  'font-family',
  'font-weight',
  'font-style',
  'text-decoration',
  'transform'
]);

/** Conversion snapshots from group_space_conversion; only these use inline vector overlay. */
export function isConvertedGroupSnapshot(asset: Pick<Asset, 'metadata' | 'filename'> | null): boolean {
  if (!asset) return false;
  if (asset.metadata?.snapshot_kind === 'group_space_clone') return true;
  const filename = String(asset.filename || '');
  return filename.startsWith('group_snapshot_');
}

function parseLength(value: string | null, fallback = 0): number {
  if (!value) return fallback;
  const matched = String(value).trim().match(/^([-+]?[0-9]*\.?[0-9]+)/);
  if (!matched) return fallback;
  const parsed = Number(matched[1]);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isPaintableImageHref(href: string): boolean {
  return (
    /^data:image\//i.test(href) ||
    /^https?:\/\//i.test(href) ||
    /^blob:/i.test(href) ||
    /^\/api\/assets\//i.test(href)
  );
}

function appendSanitizedLeftoverChildren(target: Element, source: Element, doc: Document): void {
  Array.from(source.childNodes).forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const parentTag = target.tagName.toLowerCase();
      if (parentTag === 'text' || parentTag === 'tspan') {
        target.appendChild(doc.createTextNode(child.textContent || ''));
      }
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;

    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    if (!ALLOWED_LEFTOVER_TAGS.has(tag)) return;

    const clone = doc.createElementNS(SVG_NS, tag);
    Array.from(el.attributes).forEach((attr) => {
      const nameLower = attr.name.toLowerCase();
      if (nameLower.startsWith('on')) return;
      if (nameLower === 'href' || nameLower.endsWith(':href')) return;
      if (!ALLOWED_LEFTOVER_ATTRS.has(nameLower)) return;
      clone.setAttribute(attr.name, attr.value);
    });
    appendSanitizedLeftoverChildren(clone, el, doc);
    target.appendChild(clone);
  });
}

/** Strip active SVG from leftover overlay markup before innerHTML injection. */
export function sanitizeLeftoverVectorMarkup(innerHTML: string): string {
  const trimmed = innerHTML.trim();
  if (!trimmed) return '';

  const doc = new DOMParser().parseFromString(
    `<svg xmlns="${SVG_NS}">${trimmed}</svg>`,
    'image/svg+xml'
  );
  const wrapper = doc.documentElement;
  if (!wrapper || wrapper.nodeName.toLowerCase() !== 'svg' || wrapper.querySelector('parsererror')) {
    return '';
  }

  const outSvg = doc.createElementNS(SVG_NS, 'svg');
  appendSanitizedLeftoverChildren(outSvg, wrapper, doc);
  return outSvg.innerHTML;
}

export function parseInlineSvgSnapshot(markup: string): InlineSvgSnapshot | null {
  if (!markup.includes('<svg')) return null;
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== 'svg' || svg.querySelector('parsererror')) {
    return null;
  }

  const viewBox = svg.getAttribute('viewBox') || '';
  const vbParts = viewBox.trim().split(/[\s,]+/).map(Number);
  const width = parseLength(svg.getAttribute('width'), vbParts[2] || 0);
  const height = parseLength(svg.getAttribute('height'), vbParts[3] || 0);

  const images: SnapshotImageLayer[] = [];
  Array.from(svg.querySelectorAll('image')).forEach((node) => {
    const href =
      node.getAttribute('href') ||
      node.getAttribute('xlink:href') ||
      node.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ||
      '';
    if (!href || !isPaintableImageHref(href)) return;

    const xAttr = node.getAttribute('x');
    const yAttr = node.getAttribute('y');
    const wAttr = node.getAttribute('width');
    const hAttr = node.getAttribute('height');
    const fullFrame =
      xAttr == null &&
      yAttr == null &&
      (wAttr === '100%' || hAttr === '100%' || (wAttr == null && hAttr == null));

    images.push({
      href,
      x: parseLength(xAttr, 0),
      y: parseLength(yAttr, 0),
      width: wAttr === '100%' ? width : parseLength(wAttr, width || 0),
      height: hAttr === '100%' ? height : parseLength(hAttr, height || 0),
      fullFrame
    });
    node.parentNode?.removeChild(node);
  });

  const rawLeftover = svg.innerHTML;
  const vectorMarkup = sanitizeLeftoverVectorMarkup(rawLeftover);

  return {
    viewBox: viewBox || (width > 0 && height > 0 ? `0 0 ${width} ${height}` : '0 0 1 1'),
    width: width || 1,
    height: height || 1,
    images,
    vectorMarkup
  };
}