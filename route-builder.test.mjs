import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleRoutes } from './route-builder.mjs';

test('同五层入口有真实独立选择，联合路径不能用九字节无损编码全部', () => {
  const outline = sampleRoutes('evening', 257, 5);
  assert.equal(outline.match(/\bcase \d+/g).length, 257 * 5);
  assert.equal(outline.match(/select visitor_choice_\d+/g).length, 5);
  assert.equal(outline.match(/wait visitor/g).length, 257);
  assert.equal(outline.match(/light\(start\)/g).length, 257);
  const oneProgram = 257n ** 5n;
  assert(oneProgram > (1n << 40n));
  assert(oneProgram ** 2n > (1n << 72n));
});
