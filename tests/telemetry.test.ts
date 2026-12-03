import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  byteSize,
  coreCount,
  EMPTY_TELEMETRY,
  type HistoryPoint,
  historySeed,
  pushSample,
  ratesOf,
  SAMPLES,
  type StatsReading,
  seedTelemetry,
  sparkBars,
  sparkPath,
  withReading,
} from '../frontend/src/elements/console/telemetry.ts';

const reading = (over: Partial<StatsReading> = {}): StatsReading => ({
  state: 'running',
  cpuAbsolute: 12.5,
  memoryBytes: 1024,
  diskBytes: 4096,
  uptime: 10_000,
  network: { rxBytes: 1000, txBytes: 500 },
  ...over,
});

describe('console telemetry', () => {
  test('the history keeps the newest samples, never more than its size', () => {
    assert.deepEqual(pushSample([], 3), [3]);
    assert.deepEqual(pushSample([1, 2, 3], 4, 3), [2, 3, 4]);
    // a list already over the size (a smaller size than it was kept at) is cut down too
    assert.deepEqual(pushSample([1, 2, 3, 4, 5], 6, 3), [4, 5, 6]);
    const full = Array.from({ length: SAMPLES }, (_, i) => i);
    const next = pushSample(full, 99);
    assert.equal(next.length, SAMPLES);
    assert.equal(next.at(-1), 99);
    assert.equal(next[0], 1);
    // the list it was given is left alone
    assert.equal(full.length, SAMPLES);
    assert.equal(full.at(-1), SAMPLES - 1);
  });

  test('a sample that is not a positive number counts as nothing', () => {
    assert.deepEqual(pushSample([], Number.NaN), [0]);
    assert.deepEqual(pushSample([], -4), [0]);
    assert.deepEqual(pushSample([], Number.POSITIVE_INFINITY), [0]);
  });

  test('network rates need an earlier reading and totals that only grow', () => {
    const before = { rx: 1000, tx: 500, uptime: 10_000, at: 0 };
    assert.equal(ratesOf(null, before), null);
    assert.deepEqual(ratesOf(before, { rx: 3000, tx: 1500, uptime: 12_000, at: 2000 }), { rx: 1000, tx: 500 });
    assert.equal(ratesOf(before, { ...before }), null, 'no time passed');
    assert.equal(ratesOf(before, { rx: 10, tx: 10, uptime: 500, at: 1000 }), null, 'restarted');
    assert.equal(ratesOf(before, { rx: 900, tx: 600, uptime: 11_000, at: 1000 }), null, 'a total went back');
  });

  test('readings fill every curve; going offline starts them over but keeps the disk', () => {
    let history = withReading(EMPTY_TELEMETRY, reading(), 0);
    assert.deepEqual(history.cpu, [12.5]);
    assert.deepEqual(history.rx, [0], 'no rate from the first reading');
    history = withReading(history, reading({ uptime: 11_000, network: { rxBytes: 3000, txBytes: 1500 } }), 1000);
    assert.deepEqual(history.rx, [0, 2000]);
    assert.deepEqual(history.tx, [0, 1000]);
    assert.equal(withReading(history, null, 2000), history);
    const offline = withReading(history, reading({ state: 'offline', diskBytes: 8192 }), 2000);
    assert.deepEqual(offline.cpu, []);
    assert.deepEqual(offline.rx, []);
    assert.equal(offline.counters, null);
    assert.deepEqual(offline.disk, [4096, 4096, 8192]);
  });

  test('a sparkline puts the newest sample at the right edge and scales to the larger of max and the samples', () => {
    assert.deepEqual(sparkPath([], 60, 20), { line: '', area: '' });
    // 3 slots across 10 wide: 5 apart; max 10 maps 0 to the bottom pixel row and 10 to the top one, and 5 sits
    // linearly between the lift (15%) and the top
    assert.deepEqual(sparkPath([0, 5, 10], 10, 12, 10, 3), {
      line: 'M0 11L5 5.25L10 1',
      area: 'M0 11L5 5.25L10 1L10 12L0 12Z',
    });
    // a short history starts part way across
    assert.equal(sparkPath([10, 10], 10, 12, 0, 3).line, 'M5 1L10 1');
    // a sample over max raises the scale instead of clipping
    assert.equal(sparkPath([20, 10], 10, 12, 10, 3).line, 'M5 1L10 5.25');
  });

  test('a sample just above nothing is lifted off the floor, nothing stays on it', () => {
    // 0.1% of a 100% scale is drawn 15% up, not as a hairline on the bottom row
    assert.equal(sparkPath([0.1, 0.1], 10, 12, 100, 3).line, 'M5 9.49L10 9.49');
    assert.equal(sparkPath([0, 0.1], 10, 12, 100, 3).line, 'M5 11L10 9.49');
    assert.equal(sparkBars([0.1], 12, 12, 100, 3, 3), 'M9 9.49H11V12H9Z');
  });

  test('a sparkline of one sample, of nothing but zeros, or of bad values stays drawable', () => {
    assert.equal(sparkPath([4], 10, 12, 0, 3).line, 'M5 1L10 1');
    assert.equal(sparkPath([0, 0, 0], 10, 12, 0, 3).line, 'M0 11L5 11L10 11');
    assert.equal(sparkPath([Number.NaN, -1, 2], 10, 12, 0, 3).line, 'M0 11L5 11L10 1');
    // more samples than slots: only the newest are drawn
    assert.equal(sparkPath([9, 9, 0, 0, 0], 10, 12, 0, 3).line, 'M0 11L5 11L10 11');
  });

  test('bars: half slot wide columns from the right, each the highest of its group, a stub for nothing', () => {
    assert.equal(sparkBars([], 60, 20), '');
    // 3 slots across 12 wide: columns 2 wide in the middle of each 4 wide slot; same scale as the line
    assert.equal(sparkBars([0, 5, 10], 12, 12, 10, 3, 3), 'M1 11H3V12H1ZM5 5.25H7V12H5ZM9 1H11V12H9Z');
    // a short history fills in from the right
    assert.equal(sparkBars([10], 12, 12, 0, 3, 3), 'M9 1H11V12H9Z');
    // six samples in three columns: pairs from the newest back, each column its pair's highest
    assert.equal(sparkBars([1, 4, 2, 2, 0, 8], 12, 12, 8, 6, 3), 'M1 5.25H3V12H1ZM5 7.38H7V12H5ZM9 1H11V12H9Z');
    // nothing at all still draws a row of stubs, and bad values count as nothing
    assert.equal(sparkBars([0, Number.NaN, -1], 12, 12, 0, 3, 3), 'M1 11H3V12H1ZM5 11H7V12H5ZM9 11H11V12H9Z');
  });

  test("core's history seeds the curves from its first sampled point to its last, the network as rates", () => {
    const point = (over: Partial<HistoryPoint> = {}): HistoryPoint => ({
      sampled_seconds: 2,
      cpu_average: 10,
      memory_average_bytes: 2048,
      disk_bytes: 4096,
      network_rx_bytes: 400,
      network_tx_bytes: 200,
      ...over,
    });
    const none = point({
      sampled_seconds: null,
      cpu_average: null,
      memory_average_bytes: null,
      disk_bytes: null,
      network_rx_bytes: null,
      network_tx_bytes: null,
    });
    // before the history starts, a point the server was off for (sampled, nothing running), and points the node
    // has not written down yet
    const off = point({ sampled_seconds: 0, cpu_average: null, memory_average_bytes: null, disk_bytes: null });
    const seed = historySeed([none, point(), off, point({ cpu_average: 30 }), off, none], 2);
    assert.deepEqual(seed, {
      cpu: [10, 0, 30],
      memory: [2048, 0, 2048],
      disk: [4096, 4096, 4096],
      rx: [200, 200, 200],
      tx: [100, 100, 100],
    });
    assert.equal(historySeed([none, off], 1), null);
    assert.equal(historySeed([], 1), null);
  });

  test('a seed goes before the live samples, the newest kept', () => {
    const live = { ...EMPTY_TELEMETRY, cpu: [3, 4], memory: [5], counters: { rx: 1, tx: 1, uptime: 1, at: 1 } };
    const seeded = seedTelemetry(live, { cpu: [1, 2], memory: [9], disk: [7], rx: [], tx: [] }, 3);
    assert.deepEqual(seeded.cpu, [2, 3, 4]);
    assert.deepEqual(seeded.memory, [9, 5]);
    assert.deepEqual(seeded.disk, [7]);
    assert.deepEqual(seeded.counters, live.counters);
  });

  test('a plan limit shows to one decimal in its largest unit, never rounded down to a smaller plan', () => {
    const mib = 1024 * 1024;
    assert.deepEqual(byteSize(1280 * mib), { value: 1.3, unit: 'GiB' });
    assert.deepEqual(byteSize(1024 * mib), { value: 1, unit: 'GiB' });
    assert.deepEqual(byteSize(1536 * mib), { value: 1.5, unit: 'GiB' });
    assert.deepEqual(byteSize(1000 * mib), { value: 1000, unit: 'MiB' });
    assert.deepEqual(byteSize(20 * 1024 * mib), { value: 20, unit: 'GiB' });
    assert.deepEqual(byteSize(0), { value: 0, unit: 'B' });
  });

  test('a live rate reads in the short unit form on both pages, idle included', () => {
    // what a stopped server or an empty window gives: no "0 Bytes", no NaN
    assert.deepEqual(byteSize(0.4), { value: 0, unit: 'B' });
    assert.deepEqual(byteSize(Number.NaN), { value: 0, unit: 'B' });
    assert.deepEqual(byteSize(512.6), { value: 512.6, unit: 'B' });
    assert.deepEqual(byteSize(1023), { value: 1023, unit: 'B' });
    assert.deepEqual(byteSize(1500.7), { value: 1.5, unit: 'KiB' });
    // past the last unit it stays in PiB rather than running off the list
    assert.deepEqual(byteSize(1024 ** 6 * 3), { value: 3072, unit: 'PiB' });
  });

  test('a CPU limit reads as cores', () => {
    assert.equal(coreCount(100), 1);
    assert.equal(coreCount(250), 2.5);
    assert.equal(coreCount(50), 0.5);
    assert.equal(coreCount(400), 4);
  });
});
