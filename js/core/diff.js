// 원문 ↔ 수정본 비교 (순수 모듈)
import { escapeHtml } from './markup.js';

export const TOKEN_LIMIT = 4000;

/** 어절 + 뒤따르는 공백을 한 토큰으로. 비교는 어절(key)만으로 한다. */
function wordTokens(text) {
  return (text.match(/^\s+|\S+\s*/g) ?? []).map((raw) => ({ raw, key: raw.trim() }));
}
function lineTokens(text) {
  return (text.match(/[^\n]*\n|[^\n]+$/g) ?? []).map((raw) => ({ raw, key: raw.trim() }));
}

function lcsOps(a, b) {
  const ops = [];
  let head = 0;
  while (head < a.length && head < b.length && a[head].key === b[head].key) head += 1;
  let ta = a.length; let tb = b.length;
  while (ta > head && tb > head && a[ta - 1].key === b[tb - 1].key) { ta -= 1; tb -= 1; }
  for (let i = 0; i < head; i += 1) ops.push({ type: 'same', a: a[i].raw, b: b[i].raw });

  const n = ta - head; const m = tb - head;
  if (n > TOKEN_LIMIT || m > TOKEN_LIMIT) {
    // 줄 단위로도 상한을 넘는 예외적 원고: 가운데 전체를 바뀐 것으로 본다.
    for (let i = head; i < ta; i += 1) ops.push({ type: 'del', a: a[i].raw });
    for (let j = head; j < tb; j += 1) ops.push({ type: 'add', b: b[j].raw });
  } else if (n || m) {
    const w = m + 1;
    const dp = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        dp[i * w + j] = a[head + i].key === b[head + j].key
          ? dp[(i + 1) * w + j + 1] + 1
          : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
      }
    }
    let i = 0; let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[head + i].key === b[head + j].key) {
        ops.push({ type: 'same', a: a[head + i].raw, b: b[head + j].raw }); i += 1; j += 1;
      } else if (i < n && (j >= m || dp[(i + 1) * w + j] >= dp[i * w + j + 1])) {
        ops.push({ type: 'del', a: a[head + i].raw }); i += 1;
      } else {
        ops.push({ type: 'add', b: b[head + j].raw }); j += 1;
      }
    }
  }
  for (let i = ta, j = tb; i < a.length; i += 1, j += 1) ops.push({ type: 'same', a: a[i].raw, b: b[j].raw });
  return ops;
}

function compare(original, revised) {
  const left = String(original ?? '').replace(/\r\n?/g, '\n');
  const right = String(revised ?? '').replace(/\r\n?/g, '\n');
  let a = wordTokens(left); let b = wordTokens(right);
  if (a.length > TOKEN_LIMIT || b.length > TOKEN_LIMIT) { a = lineTokens(left); b = lineTokens(right); }

  // 이어진 바뀜 안에서는 삭제를 먼저, 추가를 나중에 묶는다.
  const groups = [];
  let del = []; let add = [];
  const flush = () => {
    if (del.length) groups.push({ type: 'del', a: del.join('') });
    if (add.length) groups.push({ type: 'add', b: add.join('') });
    del = []; add = [];
  };
  for (const op of lcsOps(a, b)) {
    if (op.type === 'del') del.push(op.a);
    else if (op.type === 'add') add.push(op.b);
    else {
      flush();
      const last = groups[groups.length - 1];
      if (last?.type === 'same') { last.a.push(op.a); last.b.push(op.b); } else groups.push({ type: 'same', a: [op.a], b: [op.b] });
    }
  }
  flush();
  return groups.map((g) => (g.type === 'same' ? { type: 'same', a: g.a.join(''), b: g.b.join('') } : g));
}

export function diffWords(original, revised) {
  return compare(original, revised).map((g) => ({ type: g.type, text: g.type === 'del' ? g.a : g.b }));
}

const wrap = (tag, cls, raw) => {
  const body = raw.trim();
  if (!body) return escapeHtml(raw);
  const at = raw.indexOf(body);
  return `${escapeHtml(raw.slice(0, at))}<${tag} class="${cls}">${escapeHtml(body)}</${tag}>${escapeHtml(raw.slice(at + body.length))}`;
};
const words = (s) => (s.match(/\S+/g) ?? []).length;

/** stats.changedRatio 는 0~1 (바뀐 어절 ÷ 양쪽 전체 어절). added/removed 는 이어진 구간 수(곳). */
export function buildDiffHtml(original, revised) {
  let leftHtml = ''; let rightHtml = '';
  let added = 0; let removed = 0; let changed = 0; let total = 0;
  for (const g of compare(original, revised)) {
    if (g.type === 'same') {
      leftHtml += escapeHtml(g.a); rightHtml += escapeHtml(g.b); total += words(g.a) + words(g.b);
    } else if (g.type === 'del') {
      const w = words(g.a); leftHtml += wrap('del', 'd-del', g.a); if (w) removed += 1; changed += w; total += w;
    } else {
      const w = words(g.b); rightHtml += wrap('ins', 'd-add', g.b); if (w) added += 1; changed += w; total += w;
    }
  }
  return { leftHtml, rightHtml, stats: { added, removed, changedRatio: total ? changed / total : 0 } };
}

export function diffStatsLabel({ added, removed, changedRatio }) {
  const pct = changedRatio > 0 && changedRatio < 0.01 ? '1% 미만' : `${Math.round(changedRatio * 100)}%`;
  return `추가 ${added}곳 · 삭제 ${removed}곳 · 바뀐 비율 ${pct}`;
}
