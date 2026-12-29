// 글자 수·원고지 매수·날짜·파일명 (순수 모듈)

export function normalizeNewlines(text) {
  return String(text ?? '').replace(/\r\n?/g, '\n');
}

/** 유니코드 문자(코드 포인트) 기준으로 센다. 이모지도 1자다. */
function charLength(text) {
  let n = 0;
  for (const _ of text) n += 1;
  return n;
}

export function countChars(text) {
  const t = normalizeNewlines(text);
  const withSpace = charLength(t);
  return {
    withSpace,
    withoutSpace: charLength(t.replace(/\s+/g, '')),
    sheets: withSpace / 200,
    sheetsCeil: Math.ceil(withSpace / 200),
  };
}

/** 원고지 매수를 소수 둘째 자리로. 1.005 같은 이진 소수 오차를 보정한다. */
export function sheetLabel(sheets) {
  const n = Number(sheets);
  if (!Number.isFinite(n)) return '0.00';
  return (Math.round(n * 100 + 1e-6) / 100).toFixed(2);
}

const pad = (n) => String(n).padStart(2, '0');

/** 어느 기기에서든 한국 시각(UTC+9)으로 맞춘다. */
function kstParts(value) {
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms + 9 * 3600 * 1000);
  return {
    y: String(d.getUTCFullYear()).padStart(4, '0'), m: pad(d.getUTCMonth() + 1), d: pad(d.getUTCDate()),
    hh: pad(d.getUTCHours()), mm: pad(d.getUTCMinutes()),
  };
}

export function formatDateTime(iso) {
  const p = iso == null ? null : kstParts(iso);
  return p ? `${p.y}-${p.m}-${p.d} ${p.hh}:${p.mm}` : '';
}

export function ymd(date = new Date()) {
  const p = kstParts(date);
  return p ? `${p.y}${p.m}${p.d}` : '';
}

export function safeFilePart(title) {
  const cleaned = String(title ?? '').trim()
    .replace(/[\u0000-\u001f]/g, ' ')
    .replace(/[/\\:*?"<>|]/g, '_');
  return [...cleaned].slice(0, 40).join('').trim() || '제목없음';
}
