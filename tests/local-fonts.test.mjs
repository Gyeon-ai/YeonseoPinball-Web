import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// 글꼴은 사이트 안의 파일만 쓴다(2026-12-24 사용자 "깃허브 핀볼 web에도 글꼴 적용해줘").
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTSIDE = /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net/;

test('바깥 글꼴 주소가 없고, 부르는 글꼴 파일이 모두 있다', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const scss = readFileSync(join(ROOT, 'assets/style.scss'), 'utf8');
  assert.doesNotMatch(html, OUTSIDE);
  assert.doesNotMatch(scss, OUTSIDE);
  const sheets = [...html.matchAll(/href="(assets\/fonts\/[^"]+\.css)"/g)].map((m) => m[1]);
  assert.ok(sheets.length > 0);
  for (const sheet of sheets) {
    const css = readFileSync(join(ROOT, sheet), 'utf8');
    assert.doesNotMatch(css, /https?:/);
    for (const [, url] of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(join(ROOT, 'assets/fonts', url)), url);
  }
  for (const [, url] of scss.matchAll(/url\((fonts\/[^)]+)\)/g)) assert.ok(existsSync(join(ROOT, 'assets', url)), url);
});
