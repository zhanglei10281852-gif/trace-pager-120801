export function createDevice(pages, profile) {
  const resident = new Map();
  const events = [];
  let step = -1;
  let reads = 0;
  let remainingReportBytes = profile.traceBytes;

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
      reads++;
      events.push({ step, read: page });
    }
    return Buffer.from(resident.get(page));
  }

  function discard(page) {
    if (resident.delete(page)) events.push({ step, discard: page });
  }

  function note(bytes) {
    if (bytes.byteLength > remainingReportBytes) throw new Error('回传预算不足');
    remainingReportBytes -= bytes.byteLength;
    events.push({ step, report: Buffer.from(bytes).toString('hex') });
  }

  return { tick, get, discard, note, events };
}
