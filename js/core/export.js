// 내보내기 빌더 (순수 모듈)
import { sheetLabel, safeFilePart } from './format.js';
import { escapeHtml, buildRedHtml } from './markup.js';
import { collectEvidence } from './diagnose.js';

export const DISCLAIMER = '이 진단은 규칙 기반 참고용이며 작품의 가치를 판정하지 않습니다.';
export const NO_SIGNAL = '뚜렷한 AI 티 신호가 적은 원고입니다.';

export const redFileName = (title, ymd) => `한솔작가_적색퇴고_${safeFilePart(title)}_${ymd}.html`;
export const summaryFileName = (title, ymd) => `한솔작가_진단요약_${safeFilePart(title)}_${ymd}.md`;
export const backupFileName = (ymd) => `hansol-writer-backup-${ymd}.json`;

const sheetsText = (c) => `${sheetLabel(c.sheets)}매 (올림 ${c.sheetsCeil}매)`;

const DOC_CSS = `
body{margin:0;background:#F6F0E4;color:#1F1A15;font:18px/1.9 "Noto Serif KR","Nanum Myeongjo","AppleMyungjo",Batang,serif;word-break:keep-all;overflow-wrap:anywhere}
main{max-width:760px;margin:0 auto;padding:40px 20px 72px}
h1{font-size:30px;line-height:1.4;margin:0 0 8px}h2{font-size:21px;margin:44px 0 12px;padding-bottom:6px;border-bottom:1px solid #B8923A}
.meta{color:#3A322A;margin:0}.score{font-size:22px;font-weight:700;margin:16px 0 0}
table{width:100%;border-collapse:collapse;font-size:16px;line-height:1.6}th,td{border-bottom:1px solid #D9CDB8;padding:8px 6px;text-align:left;vertical-align:top}
th,td:nth-child(2),td:nth-child(3){white-space:nowrap}
.card{border-bottom:1px solid #D9CDB8;padding:12px 0}.card b{display:block;font-size:15px}.card p{margin:2px 0}.card small{font-size:15px;color:#3A322A}
.doc p{text-indent:1em;margin:0 0 1em}
mark.hl{color:#C62828;background:rgba(198,40,40,.08);text-decoration:underline;text-decoration-color:#C62828;text-underline-offset:4px}
mark.hl-connector{text-decoration-style:dotted}mark.hl-abstraction{text-decoration-style:double}
footer{margin-top:48px;font-size:15px;color:#3A322A}
@media print{body{background:#fff}main{padding:0;max-width:none}mark.hl{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;

export function buildRedDocumentFile({ title, genre, dateLabel, text, result }) {
  const e = escapeHtml;
  const name = String(title ?? '').trim() || '제목 없음';
  const c = result.counts;
  const evidence = collectEvidence(result);
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${e(name)} — 적색 퇴고본</title>
<style>${DOC_CSS}</style>
</head>
<body>
<main>
<h1>${e(name)}</h1>
<p class="meta">${e(genre)} · ${e(dateLabel)}</p>
<p class="meta">공백 포함 ${c.withSpace}자 · 공백 제외 ${c.withoutSpace}자 · 200자 원고지 ${sheetsText(c)}</p>
<p class="score">AI 티 ${result.score}점 · ${e(result.grade.label)}</p>
<h2>지표 요약</h2>
<table>
<thead><tr><th>지표</th><th>점수</th><th>비중</th><th>내용</th></tr></thead>
<tbody>
${result.metrics.map((m) => `<tr data-metric="${e(m.id)}"><td>${e(m.label)}</td><td>${m.score}</td><td>${m.weight}%</td><td>${e(m.summary)}</td></tr>`).join('\n')}
</tbody>
</table>
<h2>적색 표시 원고</h2>
<div class="doc">
${buildRedHtml(text, result.highlights)}
</div>
<h2>근거 문장</h2>
${evidence.length ? evidence.map((x) => `<div class="card"><b>${e(x.label)}</b><p>${e(x.text)}</p><small>${e(x.note)}</small></div>`).join('\n') : `<p>${NO_SIGNAL}</p>`}
<h2>개선 제안</h2>
${result.suggestions.map((s) => `<div class="card"><b>${e(s.title)}</b><p>${e(s.text)}</p></div>`).join('\n')}
<footer>${DISCLAIMER}</footer>
</main>
</body>
</html>
`;
}

const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const cell = (s) => oneLine(s).replace(/\|/g, '\\|');

export function buildSummaryMarkdown({ title, genre, dateLabel, result }) {
  const c = result.counts;
  const evidence = collectEvidence(result);
  return [
    `# 진단 요약 — ${oneLine(title) || '제목 없음'}`, '',
    `- 장르: ${oneLine(genre)}`,
    `- 진단 시각: ${oneLine(dateLabel)}`,
    `- 글자 수: 공백 포함 ${c.withSpace}자 / 공백 제외 ${c.withoutSpace}자`,
    `- 200자 원고지: ${sheetsText(c)}`,
    `- 문장 ${c.sentences}개 · 문단 ${c.paragraphs}개`,
    `- AI 티 점수: ${result.score}점 (${result.grade.label})`, '',
    '## 지표', '',
    '| 지표 | 점수 | 비중 | 내용 |', '|---|---:|---:|---|',
    ...result.metrics.map((m) => `| ${cell(m.label)} | ${m.score} | ${m.weight}% | ${cell(m.summary)} |`), '',
    '## 근거 문장', '',
    ...(evidence.length ? evidence.map((x) => `- [${x.label}] ${oneLine(x.text)} — ${oneLine(x.note)}`) : [`- ${NO_SIGNAL}`]), '',
    '## 개선 제안', '',
    ...result.suggestions.map((s) => `- ${s.title}: ${oneLine(s.text)}`), '',
    DISCLAIMER,
  ].join('\n');
}
