import test from 'node:test';
import assert from 'node:assert/strict';
import { createDevice } from './page-device.mjs';

test('两份节目实际共享同一步取页配额，签入程序标识不重置配额', () => {
  const pageA = Buffer.of(11, 21, 31);
  const pageB = Buffer.of(41, 51, 61);
  const device = createDevice(new Map([['west/a', pageA], ['east/a', pageB]]), {
    readsPerTick: 1, residentPages: 2, pageBytes: 24, traceBytes: 9,
  });
  device.tick(3);
  assert.deepEqual(device.get('east/a'), pageB);
  device.tick(3);
  assert.throws(() => device.get('west/a'), /额度/);
  device.tick(4);
  assert.deepEqual(device.get('west/a'), pageA);
  assert.deepEqual(device.events.filter(({ read }) => read).map(({ step }) => step), [3, 4]);
  device.note(Buffer.alloc(5));
  assert.throws(() => device.note(Buffer.alloc(5)), /预算/);
  device.note(Buffer.alloc(4));
});
