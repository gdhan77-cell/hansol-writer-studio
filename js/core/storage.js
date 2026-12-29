// localStorage 래퍼. 저장소를 주입할 수 있어 Node 에서도 시험할 수 있다.

function resolve(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage ?? null; } catch { return null; } // 저장소 접근 자체가 막힌 브라우저
}

/** 읽기. 깨졌거나 validate 를 통과하지 못하면 `<key>.broken` 에 원문을 남기고 fallback 을 돌려준다. */
export function loadState(key, fallback, { storage, validate } = {}) {
  const store = resolve(storage);
  if (!store) return fallback;
  let raw;
  try { raw = store.getItem(key); } catch { return fallback; }
  if (raw === null || raw === undefined) return fallback;
  try {
    const value = JSON.parse(raw);
    if (!validate) return value;
    const checked = validate(value);
    if (checked !== null && checked !== undefined) return checked;
  } catch { /* 아래에서 원문 보관 */ }
  try { store.setItem(`${key}.broken`, raw); } catch { /* 보관도 실패하면 조용히 새로 시작 */ }
  return fallback;
}

export function saveState(key, value, { storage } = {}) {
  const store = resolve(storage);
  if (!store) return { ok: false, error: '이 브라우저에서는 저장소를 쓸 수 없습니다.' };
  try {
    store.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch {
    return { ok: false, error: '저장 공간이 부족하거나 저장이 막혀 있습니다.' };
  }
}
