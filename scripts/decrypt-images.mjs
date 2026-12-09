// 빌드 전에 잠근 그림(*.png.enc)을 PNG로 푼다. 폴더·열쇠 이름은 site.config.json 의 images.
// - 열쇠가 있으면: 모든 .enc를 풀어 PNG를 새로 쓴다. 열쇠가 틀리면 멈춘다.
// - 열쇠가 없으면: 이 컴퓨터에 원본 PNG가 모두 있을 때만 그대로 쓰고, 하나라도 없으면 멈춘다.
// - 잠그는 그림이 없는 사이트(images 없음)면 아무것도 하지 않는다.
// 빈 그림이나 일부 그림만으로 사이트가 만들어지지 않게 하려는 것이다. 열쇠 값은 출력하지 않는다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decrypt, hasKey, KeyError, listFiles, lockSettings, readKey, shortPath } from './image-lock.mjs';

try {
  const settings = lockSettings();
  if (!settings) {
    console.log('잠근 그림이 없는 사이트입니다(site.config.json images 없음).');
    process.exit(0);
  }
  const sealedFiles = listFiles(settings, '.png.enc');
  if (sealedFiles.length === 0) {
    throw new KeyError(`${settings.dirs.map(shortPath).join(', ')}에 암호화된 ${settings.label}(.png.enc)이 없습니다.`);
  }
  if (hasKey(settings)) {
    const key = readKey(settings);
    for (const file of sealedFiles) {
      const plain = decrypt(settings, key, file.name.slice(0, -4), readFileSync(file.path));
      writeFileSync(file.path.slice(0, -4), plain);
    }
    console.log(`${settings.label} ${sealedFiles.length}장을 풀었습니다.`);
  } else {
    const missing = sealedFiles.map((file) => file.path.slice(0, -4)).filter((path) => !existsSync(path));
    if (missing.length > 0) {
      const shown = missing.slice(0, 5).map(shortPath).join(', ') + (missing.length > 5 ? ' 외' : '');
      throw new KeyError(
        `${settings.keyEnv} 환경 변수가 없고 원본 PNG ${missing.length}장(${shown})도 없습니다. 열쇠를 넣고 다시 빌드하세요.`
      );
    }
    console.log(`${settings.keyEnv} 없음: 이 컴퓨터의 원본 PNG ${sealedFiles.length}장을 그대로 씁니다.`);
  }
} catch (error) {
  console.error(`[그림 복호화 실패] ${error.message}`);
  console.error('빌드를 멈춥니다. 그림 없이 사이트를 만들지 않습니다.');
  process.exit(1);
}
