export function createDevice(pages, profile) {
  const resident = new Map();
  const epochs = new Map();
  const events = [];
  let step = -1;
  let reads = 0;
  let remainingReportBytes = profile.traceBytes;
  let nextEpoch = 0;

  function tick(next) {
    if (!Number.isInteger(next) || next < step) throw new Error('窗口不能倒退');
    if (next > step) {
      step = next;
      reads = 0;
    }
  }

  function get(page) {
    if (!resident.has(page)) {
      if (reads >= profile.readsPerTick) throw new Error('当前读页额度用完');
      if (resident.size >= profile.residentPages) throw new Error('页驻留已满');
      const payload = pages.get(page);
      if (!payload || payload.byteLength > profile.pageBytes) throw new Error('页格式不成立');
      resident.set(page, Buffer.from(payload));
      epochs.set(page, ++nextEpoch);
      reads++;
      events.push({ step, read: page });
    }
    return Buffer.from(resident.get(page));
  }

  function discard(page) {
    if (resident.delete(page)) {
      epochs.delete(page);
      events.push({ step, discard: page });
    }
  }

  function note(bytes) {
    if (bytes.byteLength > remainingReportBytes) throw new Error('回传预算不足');
    remainingReportBytes -= bytes.byteLength;
    events.push({ step, report: Buffer.from(bytes).toString('hex') });
  }

  function lease(page) {
    get(page);
    return { page, epoch: epochs.get(page) };
  }

  function active(lease) {
    if (epochs.get(lease.page) !== lease.epoch || !resident.has(lease.page)) {
      throw new Error('程序页租约已失效');
    }
  }

  function fetch(lease, offset, count) {
    active(lease);
    const region = resident.get(lease.page);
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(count)
        || offset < 0 || count < 1 || offset + count > region.length) throw new Error('指令读取超出页面');
    events.push({ step, instruction: [lease.page, offset, count], epoch: lease.epoch });
    return Buffer.from(region.subarray(offset, offset + count));
  }

  function act(lease, record) {
    active(lease);
    if (profile.pageOwners && (profile.pageOwners[lease.page]?.program !== record.program
        || profile.pageOwners[lease.page]?.build !== record.build)) {
      throw new Error('动作不属于这份驻留制品');
    }
    if (profile.inputTrace && !profile.inputTrace.some(({ program, build, input, from }) => (
      program === record.program && build === record.build && input === record.input && step >= from
    ))) throw new Error('没有已到达的恢复来件');
    if (record.deadline !== undefined && step > record.deadline) throw new Error('动作已超出设备步限');
    events.push({ step, action: structuredClone(record), page: lease.page, epoch: lease.epoch });
  }

  const player = { lease, fetch, discard, act, note };
  return { tick, get, discard, note, lease, fetch, act, player, events };
}
