// 사이트 빌드. 12곳이 같은 한 줄(pnpm build = node scripts/site-build.mjs)을 쓴다(핀볼 Web 기초틀).
// 순서: 공통 파일 검사 → 잠근 그림 풀기 → dist 비우기 → Parcel 빌드 → 아이콘 경로 정리 → 권리 문서 복사.
// 단계를 할지 말지는 site.config.json 을 본다. 한 단계라도 실패하면 멈춘다.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));

function run(label, args) {
  const result = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`[빌드 멈춤] ${label} 단계가 실패했습니다.`);
    process.exit(result.status ?? 1);
  }
}

run('공통 파일 검사', ['scripts/check-common.mjs']);
if (config.images) run('잠근 그림 풀기', ['scripts/decrypt-images.mjs']);
run('dist 비우기', ['scripts/clean-dist.js']);
run('Parcel 빌드', [join(ROOT, 'node_modules', 'parcel', 'lib', 'bin.js'), 'build', 'index.html', '--public-url', './', '--no-cache']);
if (config.manifestIcons) run('아이콘 경로 정리', ['scripts/fix-manifest-paths.mjs']);
run('권리 문서 복사', ['scripts/copy-legal.mjs']);
