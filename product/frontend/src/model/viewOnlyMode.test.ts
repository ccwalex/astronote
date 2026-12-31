/**
 * Run from product/frontend:
 *   node --experimental-strip-types src/model/viewOnlyMode.test.ts
 */

import {
  deriveViewOnlyMode,
  parseViewOnlyFromSearch,
} from './viewOnlyMode.ts';

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(msg);
}

function testParseViewParam() {
  assert(parseViewOnlyFromSearch('?view=1') === true, 'view=1');
  assert(parseViewOnlyFromSearch('?view=true') === true, 'view=true');
  assert(parseViewOnlyFromSearch('?view=0') === false, 'view=0');
  assert(parseViewOnlyFromSearch('?view=false') === false, 'view=false');
  assert(parseViewOnlyFromSearch('') === null, 'empty');
  assert(parseViewOnlyFromSearch('?foo=1') === null, 'no view key');
  assert(parseViewOnlyFromSearch('?view=maybe') === null, 'unknown value');
}

function testDerivePrecedence() {
  assert(
    deriveViewOnlyMode({
      urlOverride: true,
      stored: false,
      prefersNarrowViewport: false,
    }) === true,
    'url wins over stored'
  );
  assert(
    deriveViewOnlyMode({
      urlOverride: false,
      stored: true,
      prefersNarrowViewport: true,
    }) === false,
    'url off wins'
  );
  assert(
    deriveViewOnlyMode({
      urlOverride: null,
      stored: true,
      prefersNarrowViewport: false,
    }) === true,
    'stored wins over viewport'
  );
  assert(
    deriveViewOnlyMode({
      urlOverride: null,
      stored: null,
      prefersNarrowViewport: true,
    }) === true,
    'narrow viewport default'
  );
  assert(
    deriveViewOnlyMode({
      urlOverride: null,
      stored: null,
      prefersNarrowViewport: false,
    }) === false,
    'wide default'
  );
}

function main() {
  testParseViewParam();
  testDerivePrecedence();
  console.log('viewOnlyMode.test.ts: all passed');
}

main();