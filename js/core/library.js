// 작품 보관함·버전 이력·백업 (순수 모듈 — 모든 함수는 새 객체를 돌려준다)

export const APP_ID = 'hansol-writer-studio';
export const SCHEMA = 1;
export const MAX_VERSIONS = 50;

export function createLibrary() {
  return { seq: 0, works: [] };
}

/** 결정적 일련번호로 만든 다음 작품 id */
export function newId(lib) {
  return `w${lib.seq + 1}`;
}

const normTitle = (t) => String(t ?? '').trim() || '제목 없음';

export function findByTitle(lib, title) {
  const t = normTitle(title);
  return lib.works.find((w) => w.title === t) ?? null;
}

export function upsertWork(lib, { title, genre = '기타', text = '', score = null, grade = null }, nowIso = new Date().toISOString()) {
  const name = normTitle(title);
  const existing = findByTitle(lib, name);
  if (!existing) {
    const work = {
      id: newId(lib), title: name, genre, createdAt: nowIso, updatedAt: nowIso, verSeq: 1,
      versions: [{ id: 'v1', no: 1, at: nowIso, text, score, grade }],
    };
    return { ...lib, seq: lib.seq + 1, works: [...lib.works, work] };
  }
  const last = existing.versions[existing.versions.length - 1];
  let next;
  if (last && last.text === text) {
    // 내용이 같으면 버전을 늘리지 않고 시각과 (있으면) 새 점수만 갱신한다.
    const same = { ...last, at: nowIso, score: score ?? last.score, grade: score == null ? last.grade : grade };
    next = { ...existing, genre, updatedAt: nowIso, versions: [...existing.versions.slice(0, -1), same] };
  } else {
    const no = existing.verSeq + 1;
    next = {
      ...existing, genre, updatedAt: nowIso, verSeq: no,
      versions: [...existing.versions, { id: `v${no}`, no, at: nowIso, text, score, grade }].slice(-MAX_VERSIONS),
    };
  }
  return { ...lib, works: lib.works.map((w) => (w.id === existing.id ? next : w)) };
}

export const removeWork = (lib, id) => ({ ...lib, works: lib.works.filter((w) => w.id !== id) });
export const getWork = (lib, id) => lib.works.find((w) => w.id === id) ?? null;
export const getVersion = (work, verId) => work?.versions.find((v) => v.id === verId) ?? null;
export const latestVersion = (work) => work?.versions[work.versions.length - 1] ?? null;
export const workCount = (lib) => lib.works.length;
export const versionCount = (lib) => lib.works.reduce((n, w) => n + w.versions.length, 0);

export function exportBackup(lib, nowIso = new Date().toISOString()) {
  return { app: APP_ID, schema: SCHEMA, exportedAt: nowIso, works: structuredClone(lib.works) };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, fallback) => (typeof v === 'string' ? v : fallback);
const isDate = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));

/** 밖에서 들어온 작품 하나를 검사해 아는 필드만 남긴다. 못 쓰는 자료면 null. */
function cleanWork(raw) {
  if (!isObj(raw) || !/^w\d{1,12}$/.test(raw.id) || typeof raw.title !== 'string') return null;
  if (!Array.isArray(raw.versions) || raw.versions.length === 0) return null;
  const versions = [];
  const seen = new Set();
  for (const v of raw.versions) {
    if (!isObj(v) || typeof v.text !== 'string' || !Number.isSafeInteger(v.no) || v.no < 1 || seen.has(v.no) || !isDate(v.at)) return null;
    seen.add(v.no);
    const scored = Number.isInteger(v.score) && v.score >= 0 && v.score <= 100;
    versions.push({ id: `v${v.no}`, no: v.no, at: v.at, text: v.text, score: scored ? v.score : null, grade: scored ? str(v.grade, null) : null });
  }
  versions.sort((a, b) => a.no - b.no);
  const last = versions[versions.length - 1];
  return {
    id: raw.id, title: normTitle(raw.title), genre: str(raw.genre, '기타'),
    createdAt: isDate(raw.createdAt) ? raw.createdAt : versions[0].at,
    updatedAt: isDate(raw.updatedAt) ? raw.updatedAt : last.at,
    verSeq: last.no, versions: versions.slice(-MAX_VERSIONS),
  };
}

const idNumber = (id) => Number(id.slice(1));

/** 저장본 검사. 올바르면 정리된 보관함, 아니면 null. */
export function reviveLibrary(raw) {
  if (!isObj(raw) || !Array.isArray(raw.works)) return null;
  const works = raw.works.map(cleanWork);
  if (works.includes(null) || new Set(works.map((w) => w.id)).size !== works.length) return null;
  const seq = Number.isSafeInteger(raw.seq) && raw.seq >= 0 ? raw.seq : 0;
  return { seq: Math.max(seq, ...works.map((w) => idNumber(w.id))), works };
}

export function importBackup(jsonText, currentLib = createLibrary()) {
  let data;
  try { data = JSON.parse(String(jsonText).replace(/^\uFEFF/, '')); } catch { return { ok: false, error: '백업 파일 형식이 아닙니다.' }; }
  if (!isObj(data) || data.app !== APP_ID) return { ok: false, error: '백업 파일 형식이 아닙니다.' };
  if (data.schema !== SCHEMA) return { ok: false, error: '지원하지 않는 백업 버전입니다.' };
  const incoming = reviveLibrary({ works: data.works });
  if (!incoming) return { ok: false, error: '백업 파일 형식이 아닙니다.' };
  const byId = new Map(incoming.works.map((w) => [w.id, w]));
  const kept = currentLib.works.map((w) => byId.get(w.id) ?? w);
  const currentIds = new Set(currentLib.works.map((w) => w.id));
  const fresh = incoming.works.filter((w) => !currentIds.has(w.id));
  return {
    ok: true,
    library: { ...currentLib, seq: Math.max(currentLib.seq, incoming.seq), works: [...kept, ...fresh] },
    added: fresh.length, replaced: incoming.works.length - fresh.length,
  };
}
