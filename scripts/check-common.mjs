// 공통 파일 검사(핀볼 Web 기초틀). common.lock.json 에 적힌 파일의 지문(sha256, 줄바꿈 차이는 무시)이
// 지금 파일과 같은지 본다. 하나라도 다르거나 없으면 실패한다. 테스트(tests/common-files.test.mjs)와
// 빌드(scripts/site-build.mjs) 맨 앞에서 돈다.
// 공통 파일은 사이트 저장소에서 직접 고치지 않는다. 핀볼 Web\기초틀\공통 에서 고치고 기초틀\도구\적용.mjs 로 넣는다.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function fingerprint(buffer) {
  const text = Buffer.from(buffer.toString('latin1').replaceAll('\r\n', '\n'), 'latin1');
  return createHash('sha256').update(text).digest('hex');
}

export function checkCommon(root = ROOT) {
  const lock = JSON.parse(readFileSync(join(root, 'common.lock.json'), 'utf8'));
  const bad = [];
  for (const [file, expected] of Object.entries(lock.files)) {
    const path = join(root, file);
    if (!existsSync(path)) bad.push(`${file} (없음)`);
    else if (fingerprint(readFileSync(path)) !== expected) bad.push(`${file} (기초틀과 다름)`);
  }
  return { base: lock.base, count: Object.keys(lock.files).length, bad };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { base, count, bad } = checkCommon();
  if (bad.length > 0) {
    console.error(`[공통 파일 검사 실패] ${bad.length}개가 기초틀(${base})과 다릅니다.`);
    for (const line of bad) console.error(`  - ${line}`);
    console.error('공통 파일은 이 저장소에서 직접 고치지 않습니다. 핀볼 Web\\기초틀 에서 고치고 적용 도구로 넣으세요.');
    process.exit(1);
  }
  console.log(`공통 파일 ${count}개가 기초틀(${base})과 같습니다.`);
}
