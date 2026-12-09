import assert from 'node:assert/strict';
import test from 'node:test';
import { checkCommon } from '../scripts/check-common.mjs';

test('공통 파일이 기초틀과 같다(다르면 핀볼 Web\\기초틀 에서 고쳐 다시 넣는다)', () => {
  const { count, bad } = checkCommon();
  assert.ok(count > 0, 'common.lock.json 에 공통 파일이 없다');
  assert.deepEqual(bad, []);
});
