import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createDevice } from './page-device.mjs';

const profile = JSON.parse(await readFile(new URL('device.json', import.meta.url), 'utf8'));

test('页窗口、驻留量和回传字节独立计量', () => {
  const pages = new Map([['p', Buffer.of(9)], ['q', Buffer.of(6)], ['r', Buffer.of(3)]]);
  const device = createDevice(pages, profile);
  device.tick(0);
  assert.deepEqual(device.get('p'), Buffer.of(9));
  device.get('p');
  assert.throws(() => device.get('q'), /额度/);
  device.tick(1);
  device.get('q');
  device.tick(2);
  assert.throws(() => device.get('r'), /驻留/);
  device.discard('p');
  device.get('r');
  assert.throws(() => device.note(Buffer.alloc(10)), /预算/);
  device.note(Buffer.of(1, 2));
  assert.equal(device.events.at(-1).report, '0102');
});
