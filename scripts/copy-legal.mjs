import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const distDir = resolve(projectRoot, 'dist');

for (const filename of ['LICENSE', 'NOTICE.md']) {
  const source = resolve(projectRoot, filename);
  const destination = resolve(distDir, basename(filename));
  copyFileSync(source, destination);
}

// 사이트에 직접 넣은 글꼴의 라이선스 원문(OFL)
const fontLicenses = resolve(projectRoot, 'assets/fonts/licenses');
mkdirSync(resolve(distDir, 'font-licenses'), { recursive: true });
for (const filename of readdirSync(fontLicenses)) {
  copyFileSync(resolve(fontLicenses, filename), resolve(distDir, 'font-licenses', filename));
}

console.log('legal notices copied to dist');
