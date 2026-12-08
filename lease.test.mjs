import test from 'node:test';
import assert from 'node:assert/strict';
import { createDevice } from './page-device.mjs';

test('曾经读过的程序页被逐出后，旧驻留代次不能发出动作', () => {
  const pages = new Map([['west/a', Buffer.of(22)], ['east/a', Buffer.of(42)]]);
  const device = createDevice(pages, { readsPerTick: 1, residentPages: 1, pageBytes: 24, traceBytes: 9 });
  device.tick(1);
  const west = device.lease('west/a');
  device.discard('west/a');
  device.tick(2);
  const east = device.lease('east/a');
  assert.throws(() => device.act(west, { program: 'west', name: 'light', deadline: 2 }), /失效/);
  assert.throws(() => device.player.fetch(west, 0, 1), /失效/);
  assert.equal(device.player.get, undefined);
  assert.equal(device.player.fetch(east, 0, 1)[0], 42);
  device.act(east, { program: 'east', name: 'speak', deadline: 2 });
  device.tick(3);
  assert.throws(() => device.act(east, { program: 'east', name: 'speak', deadline: 2 }), /步限/);
  assert.equal(device.events.filter(({ action }) => action).length, 1);
});

test('相同驻留页不能代另一构建接收恢复来件', () => {
  const pages = new Map([['west/p', Buffer.from([32])]]);
  const device = createDevice(pages, {
    readsPerTick: 1, residentPages: 2, pageBytes: 24, traceBytes: 9,
    pageOwners: { 'west/p': { program: 'west', build: 'gallery-old' } },
    inputTrace: [{ program: 'west', build: 'gallery-old', input: 'cover', from: 3 }],
  });
  device.tick(2);
  const lease = device.lease('west/p');
  const use = { program: 'west', build: 'gallery-old', input: 'cover', name: 'light', deadline: 4 };
  assert.throws(() => device.act(lease, { ...use, build: 'gallery-edit' }), /不属于/);
  assert.throws(() => device.act(lease, use), /没有已到达/);
  device.tick(3);
  device.act(lease, use);
  assert.equal(device.events.at(-1).action.build, 'gallery-old');
});
