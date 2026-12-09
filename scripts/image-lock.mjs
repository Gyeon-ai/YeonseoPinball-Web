// 스트리머 그림 잠금(암호화)·풀기 공통 부분. 12곳이 같은 파일을 쓴다(핀볼 Web 기초틀).
// 어떤 폴더를 어떤 열쇠로 잠그는지는 저장소 맨 위 site.config.json 의 "images"에서 읽는다.
// 저장소에는 암호화된 *.png.enc 만 두고, 원본 PNG는 .gitignore로 뺀다.
// 사이트를 만들 때만 GitHub Actions가 비밀 값(images.keyEnv)으로 풀어서 쓴다. 값은 어디에도 출력하지 않는다.
// 형식: 머리 표시(images.magic, 5바이트) + IV(12) + 인증 태그(16) + 암호문. AES-256-GCM,
// 잠그는 폴더 안 상대 경로(/ 구분, 하위 폴더가 없으면 파일 이름)를 추가 인증 데이터로 묶는다.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export class KeyError extends Error {}

export function readSiteConfig() {
  return JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));
}

/** site.config.json 의 images 설정을 읽는다. 잠그는 그림이 없는 사이트면 null. */
export function lockSettings(config = readSiteConfig()) {
  const images = config.images;
  if (!images) return null;
  const { keyEnv, magic, dirs, label = '그림' } = images;
  if (!/^[A-Z][A-Z0-9_]*$/.test(keyEnv ?? '')) throw new KeyError('site.config.json images.keyEnv 형식이 틀렸습니다.');
  if (typeof magic !== 'string' || Buffer.byteLength(magic) !== 5) {
    throw new KeyError('site.config.json images.magic 은 5바이트 글자여야 합니다.');
  }
  if (!Array.isArray(dirs) || dirs.length === 0) throw new KeyError('site.config.json images.dirs 가 비었습니다.');
  return { keyEnv, magic: Buffer.from(magic), dirs: dirs.map((dir) => resolve(ROOT, dir)), label };
}

/** 열쇠(32바이트를 base64로 적은 값)를 읽는다. 값은 어디에도 출력하지 않는다. */
export function readKey(settings, env = process.env) {
  const text = (env[settings.keyEnv] ?? '').trim();
  if (!text) throw new KeyError(`${settings.keyEnv} 환경 변수가 없습니다.`);
  const key = Buffer.from(text, 'base64');
  if (key.length !== 32) throw new KeyError(`${settings.keyEnv} 형식이 틀렸습니다(32바이트 base64여야 합니다).`);
  return key;
}

export function hasKey(settings, env = process.env) {
  return Boolean((env[settings.keyEnv] ?? '').trim());
}

export function encrypt(settings, key, name, plain) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(name));
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([settings.magic, iv, cipher.getAuthTag(), body]);
}

export function decrypt(settings, key, name, data) {
  const head = settings.magic.length;
  if (data.length < head + 28 || !data.subarray(0, head).equals(settings.magic)) {
    throw new KeyError(`${name}: 암호화 파일 형식이 아닙니다.`);
  }
  const iv = data.subarray(head, head + 12);
  const tag = data.subarray(head + 12, head + 28);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(name));
  decipher.setAuthTag(tag);
  try {
    return Buffer.concat([decipher.update(data.subarray(head + 28)), decipher.final()]);
  } catch {
    throw new KeyError(`${name}: 풀 수 없습니다. ${settings.keyEnv}가 틀렸거나 파일이 손상됐습니다.`);
  }
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]
  );
}

/** 잠그는 폴더들 안에서 ext로 끝나는 파일 목록. name은 폴더 기준 상대 경로(/ 구분) */
export function listFiles(settings, ext) {
  return settings.dirs
    .flatMap((dir) =>
      walk(dir)
        .filter((file) => file.endsWith(ext))
        .map((file) => ({ dir, path: file, name: relative(dir, file).split(sep).join('/') }))
    )
    .sort((a, b) => a.path.localeCompare(b.path));
}

export function shortPath(file) {
  return relative(ROOT, file).split(sep).join('/');
}
