// AI 티 진단 엔진 — 규칙 기반·결정적·순수 모듈
import { countChars } from './format.js';
import {
  CATEGORIES, MECHANICAL_ENDINGS, CONNECTORS, ABSTRACTIONS,
  PERSON_PATTERN, SENSE_STEMS, CONCRETE_NOUNS, NUMBER_PATTERN,
} from './lexicon.js';

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const WORD = /[\p{L}\p{N}]/u;
const JOSA = '(?:은|는|이|가|을|를|에|의|도|과|와|로|으로|에서|에게|까지|부터|마다|만|처럼|보다|이나|이랑|랑|하고)?';
const HANGUL_BEFORE = '(?<![가-힣])';

// ───────── 문장 나누기 ─────────

/** 문장 목록 [{start,end,text}] — 원문 오프셋 유지. `.!?…` 뒤 공백·끝, 또는 줄바꿈에서 끊는다. */
export function splitSentences(text) {
  const src = String(text ?? '');
  const out = [];
  const push = (from, to) => {
    let s = from; let e = to;
    while (s < e && /\s/.test(src[s])) s += 1;
    while (e > s && /\s/.test(src[e - 1])) e -= 1;
    if (e <= s) return;
    const body = src.slice(s, e);
    if (WORD.test(body)) out.push({ start: s, end: e, text: body });
  };
  let start = 0;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (c === '\n' || c === '\r') {
      push(start, i); start = i + 1;
    } else if ((c === '.' || c === '!' || c === '?' || c === '…') && (i + 1 === src.length || /\s/.test(src[i + 1]))) {
      push(start, i + 1); start = i + 1;
    }
  }
  push(start, src.length);
  return out;
}

export function countParagraphs(text) {
  return String(text ?? '').replace(/\r\n?/g, '\n').split(/\n[^\S\n]*\n/).filter((p) => p.trim()).length;
}

// ───────── 사전 일치 ─────────

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 긴 표현이 먼저 일치하도록 하나의 정규식으로 묶는다. */
function compile(entries) {
  const sorted = [...entries].sort((a, b) => b.term.length - a.term.length);
  const source = sorted.map((e) => {
    const body = escapeRe(e.term).replace(/ /g, '[^\\S\\r\\n]+');
    return `(${e.lead ? HANGUL_BEFORE : ''}${e.notBefore ? `(?<!${e.notBefore})` : ''}${body}${e.after ?? ''})`;
  }).join('|');
  return { re: new RegExp(source, 'g'), entries: sorted };
}

const RX = {
  ending: compile(MECHANICAL_ENDINGS),
  connector: compile(CONNECTORS),
  abstraction: compile(ABSTRACTIONS),
};
const PERSON_RE = new RegExp(`${HANGUL_BEFORE}(?:${PERSON_PATTERN})(?![가-힣])`, 'g');
const SENSE_RE = new RegExp(`${HANGUL_BEFORE}(?:${SENSE_STEMS.join('|')})`, 'g');
const CONCRETE_RE = new RegExp(`${HANGUL_BEFORE}(?:${[...CONCRETE_NOUNS].sort((a, b) => b.length - a.length).join('|')})${JOSA}(?![가-힣])|${NUMBER_PATTERN}`, 'g');
const DIALOGUE_RE = /["“「][^"”」\n]{1,300}["”」]/g;

function scan(text, { re, entries }) {
  const hits = [];
  for (const m of text.matchAll(re)) {
    const idx = m.slice(1).findIndex((g) => g !== undefined);
    hits.push({ start: m.index, end: m.index + m[0].length, match: m[0], entry: entries[idx] });
  }
  return hits;
}

/** pos 를 품은 문장의 번호 (이진 탐색) */
function sentenceIndex(sentences, pos) {
  let lo = 0; let hi = sentences.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const s = sentences[mid];
    if (pos < s.start) hi = mid - 1; else if (pos >= s.end) lo = mid + 1; else return mid;
  }
  return -1;
}

/** 일치한 곳이 보이도록 60자 안팎만 원문 그대로 떼어 낸다. */
function excerpt(sentence, start, end) {
  const { text, start: base } = sentence;
  if (text.length <= 64) return text;
  const from = Math.max(0, Math.min(start - base - 24, text.length - 60));
  const to = Math.min(text.length, Math.max(from + 60, end - base));
  return `${from > 0 ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}`;
}

function makeFinding(text, sentences, start, end, note) {
  const s = sentences[sentenceIndex(sentences, start)];
  return { start, end, text: s ? excerpt(s, start, end) : text.slice(start, end), match: text.slice(start, end), note };
}

// ───────── 종결 어미 ─────────

const CLOSERS = /["'”’」』)\]\s]+$/;

/** 종결 정보: 평서형 여부, 같은 어미를 가르는 열쇠, 마지막 어절 위치 */
function endingOf(sentence) {
  const noQuote = sentence.text.replace(CLOSERS, '');
  const asks = /[?!]+$/.test(noQuote);
  const quoted = /^["“「'‘]/.test(sentence.text) && noQuote.length < sentence.text.length;
  const bare = noQuote.replace(/[.!?…,~]+$/, '').replace(CLOSERS, '');
  const plain = !asks && !quoted && /다$/.test(bare);
  const word = /\S+$/.exec(bare);
  return {
    plain,
    key: plain && bare.length >= 2 ? bare.slice(-2) : null,
    start: sentence.start + (word ? word.index : 0),
    end: sentence.start + bare.length,
  };
}

function endingMetric(text, sentences, counts) {
  const n = sentences.length;
  const hits = scan(text, RX.ending);
  const findings = hits.map((h) => makeFinding(text, sentences, h.start, h.end, `기계적 서술 어미 '${h.entry.term}'`));
  const ends = sentences.map(endingOf);
  const plainRatio = ends.filter((e) => e.plain).length / n;

  let runs = 0;
  for (let i = 0; i < n;) {
    let j = i + 1;
    while (j < n && ends[i].key && ends[j].key === ends[i].key) j += 1;
    if (ends[i].key && j - i >= 3) {
      runs += 1;
      for (let k = i; k < j; k += 1) {
        findings.push(makeFinding(text, sentences, ends[k].start, ends[k].end, `'~${ends[i].key}' 종결이 ${j - i}문장 이어짐`));
      }
    }
    i = j;
  }
  findings.sort((a, b) => a.start - b.start || b.end - a.end);

  let score = Math.min(50, (hits.length / Math.max(300, counts.withSpace)) * 1000 * 4.5);
  score += Math.min(36, runs * 18);
  if (n >= 4) {
    if (plainRatio >= 0.85) score += 24;
    else if (plainRatio >= 0.6) score += 10;
    score -= (1 - plainRatio) * 20;
  }
  return {
    score: clamp(score), count: hits.length + runs, findings,
    summary: `기계적 어미 ${hits.length}곳 · 같은 어미 연속 ${runs}구간 · 평서형 ${Math.round(plainRatio * 100)}%`,
  };
}

// ───────── 연결어·추상어 ─────────

function connectorMetric(text, sentences) {
  const n = sentences.length;
  const hits = scan(text, RX.connector);
  const weighted = hits.reduce((sum, h) => sum + (h.entry.weight ?? 1), 0);
  const translation = hits.filter((h) => h.entry.kind === 'translation').length;
  const base = Math.max(n, 3);
  return {
    score: clamp((weighted / base) * 75 + (translation / base) * 45), count: hits.length,
    findings: hits.map((h) => makeFinding(text, sentences, h.start, h.end,
      h.entry.kind === 'translation' ? `번역투 구문 '${h.entry.term}'` : `기계적 연결어 '${h.entry.term}'`)),
    summary: `연결어·번역투 ${hits.length}곳 (번역투 ${translation}곳)`,
  };
}

function abstractionMetric(text, sentences, counts) {
  const base = Math.max(sentences.length, 3);
  const hits = scan(text, RX.abstraction);
  const strong = hits.filter((h) => h.entry.kind === 'intensifier' || h.entry.term === '진정한').length;
  return {
    score: clamp((hits.length / base) * 45 + (hits.length / Math.max(100, counts.withSpace)) * 100 * 14 + Math.min(20, strong * 5)),
    count: hits.length,
    findings: hits.map((h) => makeFinding(text, sentences, h.start, h.end,
      h.entry.kind === 'intensifier' ? `과한 수식 '${h.entry.term}'` : `추상·상투 표현 '${h.entry.term}'`)),
    summary: `추상어·상투 수식 ${hits.length}곳 (과한 수식 ${strong}곳)`,
  };
}

// ───────── 리듬 ─────────

function rhythmMetric(text, sentences) {
  const n = sentences.length;
  // 문장이 3개보다 적으면 리듬을 판단하지 않고 0점으로 둔다.
  if (n < 3) return { score: 0, count: 0, findings: [], summary: '문장이 3개보다 적어 리듬은 판단하지 않았습니다' };
  const lens = sentences.map((s) => s.text.replace(/\s+/g, '').length);
  const mean = lens.reduce((a, b) => a + b, 0) / n;
  const cv = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / n) / mean;

  let score;
  if (cv < 0.25) score = 100 - (cv / 0.25) * 30;
  else if (cv < 0.45) score = 70 - ((cv - 0.25) / 0.2) * 35;
  else if (cv < 0.55) score = 35 - ((cv - 0.45) / 0.1) * 20;
  else score = Math.max(0, 15 - ((cv - 0.55) / 0.35) * 15);

  const runs = [];
  for (let i = 0; i < n;) {
    let j = i + 1;
    while (j < n && Math.abs(lens[j] - lens[i]) <= lens[i] * 0.1) j += 1;
    if (j - i >= 3) runs.push({ from: i, size: j - i });
    i = j;
  }
  score += Math.min(15, runs.length * 5);
  const findings = [...runs].sort((a, b) => b.size - a.size || a.from - b.from).slice(0, 3).map((r) => {
    const s = sentences[r.from];
    return makeFinding(text, sentences, s.start, s.end, `비슷한 길이의 문장이 ${r.size}개 이어짐`);
  });
  return {
    score: clamp(score), count: runs.length, findings,
    summary: `문장 길이 변동 ${cv.toFixed(2)} · 비슷한 길이 연속 ${runs.length}구간`,
  };
}

// ───────── 인간의 결 ─────────

function humanMetric(text, sentences, cliches) {
  const base = Math.max(sentences.length, 3);
  const touch = new Array(sentences.length).fill(0);
  const tally = (re) => {
    let c = 0;
    for (const m of text.matchAll(re)) {
      c += 1;
      const i = sentenceIndex(sentences, m.index);
      if (i >= 0) touch[i] += 1;
    }
    return c;
  };
  const person = tally(PERSON_RE);
  const sense = tally(SENSE_RE);
  const concrete = tally(CONCRETE_RE);
  const talk = [...text.matchAll(DIALOGUE_RE)].length;
  const humanScore = Math.min(25, (person / base) * 60) + Math.min(35, (sense / base) * 70)
    + Math.min(40, (concrete / base) * 45) + Math.min(12, (talk / base) * 40);
  // 연결어·추상어가 섞인 문장은 사물이 있어도 '좋은 결'로 꼽지 않는다.
  const spoiled = new Set(cliches.map((f) => sentenceIndex(sentences, f.start)));
  const findings = touch.map((t, i) => ({ t, i })).filter((x) => x.t >= 2 && !spoiled.has(x.i))
    .sort((a, b) => b.t - a.t || a.i - b.i).slice(0, 3)
    .map(({ i }) => makeFinding(text, sentences, sentences[i].start, sentences[i].end, '좋은 결: 감각과 사물이 살아 있는 문장'));
  return {
    score: clamp(100 - humanScore), count: person + sense + concrete, findings,
    summary: `인칭 ${person} · 감각 ${sense} · 구체물 ${concrete} · 대화 ${talk}`,
    dry: sentences[touch.indexOf(0)] ?? null,
  };
}

// ───────── 종합 ─────────

export function gradeOf(score) {
  if (score >= 75) return { code: 'veryhigh', label: '매우 높음' };
  if (score >= 55) return { code: 'high', label: 'AI 티 높음' };
  if (score >= 30) return { code: 'caution', label: '주의' };
  return { code: 'human', label: '자연스러움' };
}

/** 겹치면 긴 구간을 남기고 위치순으로 정렬한다. */
export function resolveHighlights(items, length) {
  const used = new Uint8Array(length);
  const kept = [];
  const ordered = items.filter((h) => h.start >= 0 && h.end > h.start && h.end <= length)
    .map((h, order) => ({ h, order }))
    .sort((a, b) => (b.h.end - b.h.start) - (a.h.end - a.h.start) || a.h.start - b.h.start || a.order - b.order);
  for (const { h } of ordered) {
    let free = true;
    for (let i = h.start; i < h.end && free; i += 1) if (used[i]) free = false;
    if (!free) continue;
    used.fill(1, h.start, h.end);
    kept.push(h);
  }
  return kept.sort((a, b) => a.start - b.start);
}

const ADVICE = {
  ending: ['종결 어미를 섞어 보세요', '`~였다`/`~다`로 끝나는 문장을 대화·의문·명사형 종결로 섞어 보세요.'],
  connector: ['연결어를 덜어 보세요', '`그러므로·결론적으로`를 빼고 장면으로 잇거나 `그래서`, `그런데` 같은 입말로 바꿔 보세요.'],
  abstraction: ['추상어를 사물로 바꿔 보세요', '`중요성·가치·의미`를 사물·행동·숫자로 바꿔 보세요.'],
  rhythm: ['문장 길이를 흔들어 보세요', '짧은 문장과 긴 문장을 번갈아 보세요.'],
  human: ['감각과 사물을 놓아 보세요', '냄새·소리·온도와 손에 잡히는 사물을 한두 개 넣어 보세요.'],
};
const GENERAL = [
  { cat: 'general', title: '소리 내어 읽어 보세요', text: '숨이 차거나 혀가 걸리는 문장에 표시해 두고, 그 자리부터 고쳐 보세요.' },
  { cat: 'general', title: '하루 묵혀 다시 읽어 보세요', text: '시간을 두고 흑백 정독본으로 읽으면 화면에서 놓친 군더더기가 보입니다.' },
  { cat: 'general', title: '첫 문장과 끝 문장을 견주어 보세요', text: '두 문장만 나란히 놓고 글이 어디까지 걸어왔는지 확인해 보세요.' },
];

function buildSuggestions(metrics, dry) {
  const short = (s) => { const c = [...s.replace(/\s+/g, ' ')]; return c.length > 32 ? `${c.slice(0, 32).join('')}…` : c.join(''); };
  const picked = metrics.filter((m) => m.score >= 30).sort((a, b) => b.score - a.score).map((m) => {
    const [title, text] = ADVICE[m.id];
    const sample = m.id === 'human' ? dry?.text : (m.id === 'rhythm' ? m.findings[0]?.text : m.findings[0]?.match);
    const lead = m.id === 'human' ? `이 원고에서 찾은 인칭·감각·구체물은 ${m.count}개입니다.` : `이 원고에서 ${m.count}곳을 찾았습니다.`;
    const tail = sample ? ` ${m.id === 'human' ? '손볼 만한 문장' : '예'}: “${short(sample)}”` : '';
    return { cat: m.id, title, text: `${text} ${lead}${tail}` };
  });
  for (const g of GENERAL) if (picked.length < 3) picked.push({ ...g });
  return picked;
}

export function diagnose(input) {
  const text = String(input ?? '');
  const sentences = splitSentences(text);
  const counts = { ...countChars(text), sentences: sentences.length, paragraphs: countParagraphs(text) };

  if (sentences.length === 0) {
    return {
      counts, score: 0, grade: gradeOf(0),
      metrics: CATEGORIES.map(({ id, label, weight }) => ({ id, label, weight, score: 0, count: 0, summary: '진단할 문장이 없습니다', findings: [] })),
      highlights: [], suggestions: [],
    };
  }

  const connector = connectorMetric(text, sentences);
  const abstraction = abstractionMetric(text, sentences, counts);
  const raw = {
    ending: endingMetric(text, sentences, counts),
    connector,
    abstraction,
    rhythm: rhythmMetric(text, sentences),
    human: humanMetric(text, sentences, [...connector.findings, ...abstraction.findings]),
  };
  const metrics = CATEGORIES.map(({ id, label, weight }) => {
    const { score, count, summary, findings } = raw[id];
    return { id, label, weight, score, count, summary, findings };
  });
  const score = Math.round(metrics.reduce((sum, m) => sum + m.score * m.weight, 0) / 100);
  const marks = metrics.slice(0, 3).flatMap((m) => m.findings.map(({ start, end, note }) => ({ start, end, cat: m.id, note })));
  return {
    counts, score, grade: gradeOf(score), metrics,
    highlights: resolveHighlights(marks, text.length),
    suggestions: buildSuggestions(metrics, raw.human.dry),
  };
}

/** 화면·내보내기에 함께 쓰는 근거 목록. AI 신호가 없으면 빈 배열. */
export function collectEvidence(result, perCategory = 3) {
  const out = [];
  let signals = 0;
  for (const m of result.metrics) {
    if (m.id === 'rhythm' && m.score < 35) continue;
    const seen = new Set();
    for (const f of m.findings) {
      const key = `${f.text}|${f.note}`;
      if (seen.has(key) || seen.size >= perCategory) continue;
      seen.add(key);
      out.push({ cat: m.id, label: m.id === 'human' ? '좋은 결' : m.label, text: f.text, note: f.note });
      if (m.id !== 'human') signals += 1;
    }
  }
  return signals ? out : [];
}
