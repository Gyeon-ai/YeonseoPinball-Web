import assert from 'node:assert/strict';
import test from 'node:test';
import { KEEP_MS, loadNames, saveNames, touchNames } from '../src/savedNames.ts';

const DAY = 24 * 60 * 60 * 1000;
const T0 = 1_800_000_000_000;

function memory(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  };
}

test('명단은 7일 전까지 남고 7일이 되면 때 기록까지 지워진다', () => {
  const s = memory();
  saveNames('n', '가,나', s, T0);
  assert.equal(loadNames('n', s, T0 + KEEP_MS - 1), '가,나');
  assert.equal(loadNames('n', s, T0 + KEEP_MS), null);
  assert.equal(s.map.size, 0);
});

test('열거나 같은 명단으로 다시 굴리면 7일을 새로 세지 않는다', () => {
  const s = memory();
  saveNames('n', '가', s, T0);
  loadNames('n', s, T0 + 5 * DAY);
  saveNames('n', '가', s, T0 + 5 * DAY);
  assert.equal(loadNames('n', s, T0 + 7 * DAY), null);
});

test('고치거나 다시 받으면 7일을 새로 센다', () => {
  const s = memory();
  saveNames('n', '가', s, T0);
  saveNames('n', '가,나', s, T0 + 5 * DAY);
  assert.equal(loadNames('n', s, T0 + 11 * DAY), '가,나');
  touchNames('n', s, T0 + 11 * DAY);
  assert.equal(loadNames('n', s, T0 + 17 * DAY), '가,나');
  assert.equal(loadNames('n', s, T0 + 18 * DAY), null);
});

test('때가 없는 옛 명단과 앞선 시계는 지금부터 센다', () => {
  const s = memory({ n: '옛' });
  assert.equal(loadNames('n', s, T0), '옛');
  assert.equal(loadNames('n', s, T0 + 7 * DAY), null);
  const f = memory({ n: '가', n_at: String(T0 + 30 * DAY) });
  assert.equal(loadNames('n', f, T0), '가');
  assert.equal(f.map.get('n_at'), String(T0));
});
