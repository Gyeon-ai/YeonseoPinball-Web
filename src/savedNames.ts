// 저장한 명단을 7일 뒤 지운다(2026-12-24 사용자 "게임 명단도 7일 뒤 삭제로 해줘").
// 명단을 마지막으로 받거나 고친 때부터 센다. 게임을 열거나 공을 굴리기만 해서는 다시 세지 않는다.
// 때가 없는 옛 명단은 이 판을 처음 연 때부터 7일을 센다. 지우는 것은 게임을 열 때다.
export const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

type NameStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const timeKey = (key: string) => `${key}_at`;

/** 저장한 명단을 읽는다. 7일이 지났으면 지우고 null을 돌려준다. */
export function loadNames(key: string, storage: NameStorage = localStorage, now = Date.now()): string | null {
  const names = storage.getItem(key);
  if (names === null) return null;
  const at = Number(storage.getItem(timeKey(key)));
  if (!(at > 0) || at > now) {
    storage.setItem(timeKey(key), String(now));
    return names;
  }
  if (now - at >= KEEP_MS) {
    storage.removeItem(key);
    storage.removeItem(timeKey(key));
    return null;
  }
  return names;
}

/** 명단을 저장한다. 내용이 바뀌었을 때만 7일을 새로 센다. */
export function saveNames(key: string, names: string, storage: NameStorage = localStorage, now = Date.now()): void {
  const changed = storage.getItem(key) !== names;
  storage.setItem(key, names);
  if (changed || storage.getItem(timeKey(key)) === null) storage.setItem(timeKey(key), String(now));
}

/** 같은 명단을 다시 받았을 때도 7일을 새로 센다. */
export function touchNames(key: string, storage: NameStorage = localStorage, now = Date.now()): void {
  storage.setItem(timeKey(key), String(now));
}
