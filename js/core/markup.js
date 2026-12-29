// 적색/흑백 표시 HTML 생성 (순수 모듈)

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);
}

/** 빈 줄 기준 문단. text.slice(start, start + p.text.length) === p.text 가 항상 성립한다. */
export function splitParagraphs(text) {
  const src = String(text ?? '');
  const out = [];
  const gap = /(?:\r\n|\r(?!\n)|\n)(?:[^\S\r\n]*(?:\r\n|\r(?!\n)|\n))+/g;
  const push = (from, to) => {
    const raw = src.slice(from, to);
    if (!raw.trim()) return;
    const lead = raw.length - raw.trimStart().length;
    out.push({ start: from + lead, text: raw.trim() });
  };
  let last = 0;
  for (const m of src.matchAll(gap)) { push(last, m.index); last = m.index + m[0].length; }
  push(last, src.length);
  return out;
}

/** 문단 안의 한 줄 바꿈(시행 등)은 <br> 로 살린다. */
const inline = (s) => escapeHtml(s).replace(/\r\n?|\n/g, '<br>');

export function buildRedHtml(text, highlights = []) {
  const marks = [...highlights].sort((a, b) => a.start - b.start);
  let h = 0;
  return splitParagraphs(text).map(({ start, text: body }) => {
    const end = start + body.length;
    let html = ''; let pos = start;
    while (h < marks.length && marks[h].end <= start) h += 1;
    for (let i = h; i < marks.length && marks[i].start < end; i += 1) {
      const from = Math.max(marks[i].start, pos);
      const to = Math.min(marks[i].end, end);
      if (to <= from) continue;
      const cat = escapeHtml(marks[i].cat);
      html += inline(body.slice(pos - start, from - start));
      html += `<mark class="hl hl-${cat}" data-cat="${cat}" title="${escapeHtml(marks[i].note)}">${inline(body.slice(from - start, to - start))}</mark>`;
      pos = to;
    }
    return `<p>${html}${inline(body.slice(pos - start))}</p>`;
  }).join('\n');
}

export function buildMonoHtml(text) {
  return splitParagraphs(text).map((p) => `<p>${inline(p.text)}</p>`).join('\n');
}
