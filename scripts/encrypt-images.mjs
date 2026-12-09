// 원본 그림(*.png)을 같은 자리의 .png.enc 로 암호화한다. 폴더·열쇠 이름은 site.config.json 의 images.
// 사용: (열쇠 환경 변수를 넣고) pnpm images:encrypt
// 원본 PNG는 지우지 않는다(.gitignore로 저장소에서만 뺀다).
import { readFileSync, writeFileSync } from 'node:fs';
import { decrypt, encrypt, KeyError, listFiles, lockSettings, readKey, shortPath } from './image-lock.mjs';

try {
  const settings = lockSettings();
  if (!settings) throw new KeyError('잠그는 그림이 없는 사이트입니다(site.config.json images 없음).');
  const key = readKey(settings);
  const files = listFiles(settings, '.png');
  if (files.length === 0) throw new KeyError(`${settings.dirs.map(shortPath).join(', ')}에 원본 PNG가 없습니다.`);
  for (const file of files) {
    const plain = readFileSync(file.path);
    const sealed = encrypt(settings, key, file.name, plain);
    if (!decrypt(settings, key, file.name, sealed).equals(plain)) throw new Error(`${file.name}: 암호화 확인 실패`);
    writeFileSync(`${file.path}.enc`, sealed);
  }
  console.log(`${settings.label} ${files.length}장을 암호화했습니다.`);
} catch (error) {
  console.error(`[그림 암호화 실패] ${error.message}`);
  process.exit(1);
}
