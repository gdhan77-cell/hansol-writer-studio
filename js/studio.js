import { $, escapeHtml, copyText, downloadText, readFileText, toast, setupTabs, setupTheme, registerServiceWorker } from './dom.js';
import { diagnose, splitSentences, countParagraphs, collectEvidence } from './core/diagnose.js';
import { CATEGORIES } from './core/lexicon.js';
import { buildRedHtml, buildMonoHtml } from './core/markup.js';
import { buildDiffHtml, diffStatsLabel } from './core/diff.js';
import { buildRedDocumentFile, buildSummaryMarkdown, redFileName, summaryFileName, backupFileName, NO_SIGNAL } from './core/export.js';
import { countChars, sheetLabel, formatDateTime, ymd } from './core/format.js';
import * as Lib from './core/library.js';
import { loadState, saveState } from './core/storage.js';
import { SAMPLES } from './data/samples.js';

const STORE_KEY = 'hansol_writer_v1';
const MAX_TEXT_FILE = 2 * 1024 * 1024;
const GATED = ['downloadRedBtn', 'printExportBtn', 'printBtn', 'copyMdBtn', 'downloadMdBtn'];
const NEED_DIAGNOSIS = '먼저 원고를 진단해 주세요.';
const GENRES = [...$('msGenre').options].map((o) => o.value);

const readStore = () => loadState(STORE_KEY, { library: Lib.createLibrary(), settings: { genre: GENRES[0] } }, {
  validate(raw) {
    const library = Lib.reviveLibrary(raw?.library);
    if (!library) return null;
    const genre = raw.settings?.genre;
    return { library, settings: { genre: GENRES.includes(genre) ? genre : GENRES[0] } };
  },
});
let state = readStore();
let diagnosis = null; // { text, at, result } — 원고가 바뀌면 비운다
let openId = null;

/** 상태를 바꾸고 저장하는 유일한 통로. 저장에 실패해도 화면은 계속 쓸 수 있다. */
function commit(patch) {
  state = { ...state, ...patch };
  return saveState(STORE_KEY, state);
}

const titleOf = () => $('msTitle').value.trim();
const showError = (message = '') => { $('inputError').textContent = message; };
const say = (message) => { $('libState').textContent = message; toast(message); };

// ───────── 되돌리기 (실수로 지우거나 덮어쓴 한 번을 살린다) ─────────

function offerUndo(buttonId, restore) {
  const button = $(buttonId);
  button.hidden = false;
  button.onclick = () => { button.hidden = true; restore(); };
}

function manuscriptSnapshot() {
  return { title: $('msTitle').value, genre: $('msGenre').value, text: $('msInput').value };
}

function setManuscript({ title, genre, text }) {
  const before = manuscriptSnapshot();
  $('msTitle').value = title;
  $('msGenre').value = GENRES.includes(genre) ? genre : '기타';
  $('msInput').value = text;
  showError();
  onTextChanged();
  if (before.text.trim() && before.text !== $('msInput').value) {
    offerUndo('undoInputBtn', () => { setManuscript(before); toast('이전 원고를 되돌렸습니다.'); });
  } else $('undoInputBtn').hidden = true;
}

// ───────── 입력·통계 ─────────

function renderStats() {
  const text = $('msInput').value;
  const c = countChars(text);
  $('statWithSpace').textContent = c.withSpace;
  $('statWithoutSpace').textContent = c.withoutSpace;
  $('statSheets').textContent = sheetLabel(c.sheets);
  $('statSheetsCeil').textContent = c.sheetsCeil;
  $('statSentences').textContent = splitSentences(text).length;
  $('statParagraphs').textContent = countParagraphs(text);
}

function setGate(open) {
  for (const id of GATED) $(id).disabled = !open;
  $('exportState').textContent = open ? '진단한 원고를 내려받거나 인쇄할 수 있습니다.' : '진단을 마치면 내려받기와 인쇄를 쓸 수 있습니다.';
}

function onTextChanged() {
  renderStats();
  if (!diagnosis || diagnosis.text === $('msInput').value) return;
  // 옛 진단이 새 원고의 결과처럼 나가지 않도록 표시본과 내보내기를 함께 닫는다.
  diagnosis = null;
  setGate(false);
  $('resultBody').hidden = true;
  $('resultState').textContent = '원고가 바뀌었습니다. [진단하기]를 다시 눌러 주세요.';
  $('docRed').innerHTML = '<p class="sheet-empty">진단하면 고쳐 볼 표현이 붉게 표시됩니다.</p>';
  $('docMono').innerHTML = '<p class="sheet-empty">진단하면 색을 걷어낸 정독본이 여기에 놓입니다.</p>';
  $('monoMeta').textContent = '';
  $('printArea').replaceChildren();
  $('mdOut').value = '';
}

// ───────── 진단 ─────────

const exportInput = () => ({
  title: titleOf() || '제목 없는 원고', genre: $('msGenre').value,
  dateLabel: formatDateTime(diagnosis.at), text: diagnosis.text, result: diagnosis.result,
});

/** 제목·장르가 들어가는 곳 (진단을 다시 하지 않아도 갱신) */
function renderTitled() {
  $('monoTitle').textContent = titleOf() || '제목 없는 원고';
  if (!diagnosis) return;
  const c = diagnosis.result.counts;
  $('monoMeta').textContent = `${$('msGenre').value} · 공백 포함 ${c.withSpace}자 · 200자 원고지 ${sheetLabel(c.sheets)}매 (올림 ${c.sheetsCeil}매)`;
  $('mdOut').value = buildSummaryMarkdown(exportInput());
  $('printArea').innerHTML = `<div class="mono-head"><p class="mono-title">${escapeHtml($('monoTitle').textContent)}</p><p class="mono-meta">${escapeHtml($('monoMeta').textContent)}</p></div><div class="print-body">${buildMonoHtml(diagnosis.text)}</div>`;
}

function renderResult() {
  const { text, result } = diagnosis;
  $('resultBody').hidden = false;
  $('resultState').textContent = `진단을 마쳤습니다. AI 티 ${result.score}점, ${result.grade.label}입니다.`;
  $('aiScore').textContent = result.score;
  $('aiGrade').textContent = result.grade.label;
  $('aiGrade').dataset.grade = result.grade.code;
  $('scoreBar').style.width = `${result.score}%`;

  const desc = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.desc]));
  $('metricList').innerHTML = result.metrics.map((m) => `<div class="metric-item" data-metric="${m.id}">
<div class="metric-top"><span class="metric-label">${escapeHtml(m.label)}</span><span class="metric-score">${m.score}</span></div>
<div class="track" aria-hidden="true"><div class="metric-bar"></div></div>
<p class="metric-count">${escapeHtml(m.summary)}</p><p class="metric-desc">${escapeHtml(desc[m.id])}</p></div>`).join('');
  document.querySelectorAll('.metric-bar').forEach((bar, i) => { bar.style.width = `${result.metrics[i].score}%`; });

  $('suggestList').innerHTML = result.suggestions.map((s) =>
    `<div class="suggest-item" data-cat="${s.cat}"><h4>${escapeHtml(s.title)}</h4><p>${escapeHtml(s.text)}</p></div>`).join('');

  const evidence = collectEvidence(result);
  $('evidenceList').innerHTML = evidence.length
    ? evidence.map((x) => `<div class="evidence-item" data-cat="${x.cat}"><span class="evidence-cat">${escapeHtml(x.label)}</span><p class="evidence-text">${escapeHtml(x.text)}</p><p class="evidence-note">${escapeHtml(x.note)}</p></div>`).join('')
    : `<div class="evidence-item" data-cat="none"><p>${NO_SIGNAL}</p></div>`;

  $('docRed').innerHTML = buildRedHtml(text, result.highlights);
  $('docMono').innerHTML = buildMonoHtml(text);
  setGate(true);
  renderTitled();
}

function analyze() {
  const text = $('msInput').value;
  if (!text.trim()) {
    showError('원고를 붙여넣거나 파일을 불러온 뒤 진단해 주세요.');
    $('msInput').focus();
    return;
  }
  const result = diagnose(text);
  if (!result.counts.sentences) {
    showError('글자가 있는 문장을 찾지 못했습니다. 원고를 확인해 주세요.');
    return;
  }
  showError();
  renderStats();
  diagnosis = { text, at: new Date().toISOString(), result };
  renderResult();
  $('resultSection').scrollIntoView({ block: 'start' });
}

// ───────── 파일 ─────────

async function loadTextFile(input) {
  const file = input.files[0];
  if (!file) return;
  try {
    if (!/\.(txt|md|markdown)$/i.test(file.name)) { showError('.txt 또는 .md 파일만 불러올 수 있습니다.'); return; }
    if (file.size > MAX_TEXT_FILE) { showError('파일이 2MB보다 큽니다. 나누어 불러와 주세요.'); return; }
    // 맥에서 만든 파일의 풀어쓴 자모(NFD)를 모아써야 사전과 글자 수가 맞는다.
    const text = (await readFileText(file)).replace(/^\uFEFF/, '').normalize('NFC');
    if (text.includes('\uFFFD')) { showError('글자가 깨져 보입니다. 파일을 UTF-8 형식으로 다시 저장한 뒤 불러와 주세요.'); return; }
    setManuscript({ title: file.name.replace(/\.[^.]+$/, '').normalize('NFC'), genre: $('msGenre').value, text });
    toast('파일을 불러왔습니다.');
  } catch {
    showError('파일을 읽지 못했습니다. 다시 골라 주세요.');
  } finally {
    input.value = '';
  }
}

// ───────── 비교 ─────────

function compareRevision() {
  const original = $('msInput').value;
  const revised = $('revisedInput').value;
  if (!original.trim() || !revised.trim()) {
    $('diffStats').textContent = original.trim() ? '수정본을 먼저 넣어 주세요.' : '위쪽 원고 칸에 원문을 먼저 넣어 주세요.';
    $('diffLeft').replaceChildren();
    $('diffRight').replaceChildren();
    return;
  }
  const { leftHtml, rightHtml, stats } = buildDiffHtml(original, revised);
  $('diffLeft').innerHTML = leftHtml;
  $('diffRight').innerHTML = rightHtml;
  $('diffStats').textContent = diffStatsLabel(stats);
}

function bringOriginal() {
  const before = $('revisedInput').value;
  const original = $('msInput').value;
  if (!original.trim()) { $('diffStats').textContent = '위쪽 원고 칸에 원문을 먼저 넣어 주세요.'; return; }
  $('revisedInput').value = original;
  $('diffStats').textContent = '원문을 가져왔습니다. 고친 뒤 [비교하기]를 눌러 주세요.';
  if (before.trim() && before !== original) offerUndo('undoRevisedBtn', () => { $('revisedInput').value = before; });
  $('revisedInput').focus();
}

// ───────── 보관함 ─────────

const scoreText = (v) => (v?.score == null ? '진단 전' : `AI 티 ${v.score}점`);

function renderLibrary() {
  const lib = state.library;
  $('libCount').textContent = `작품 ${Lib.workCount(lib)}편 · 버전 ${Lib.versionCount(lib)}개`;
  const works = [...lib.works].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  $('libList').innerHTML = works.length ? works.map((w) => {
    const v = Lib.latestVersion(w);
    const name = escapeHtml(w.title);
    return `<article class="lib-item" data-id="${w.id}" data-open="${w.id === openId}"><h3>${name}</h3>
<p>${escapeHtml(w.genre)} · ${scoreText(v)} · v${v.no}</p><p>${formatDateTime(w.updatedAt)} 수정</p>
<div class="actions"><button type="button" class="btn" data-act="open" aria-label="${name} 열기">열기</button><button type="button" class="btn" data-act="remove" aria-label="${name} 삭제">삭제</button></div></article>`;
  }).join('') : '<p class="hint">아직 저장한 작품이 없습니다. 원고를 넣고 [보관함에 저장]을 눌러 보세요.</p>';

  const work = Lib.getWork(lib, openId);
  $('verTitle').hidden = !work;
  $('verTitle').textContent = work ? `「${work.title}」 버전 이력` : '';
  $('verList').innerHTML = work ? [...work.versions].reverse().map((v) => `<div class="ver-item" data-ver="${v.id}">
<strong>v${v.no}</strong><p>${formatDateTime(v.at)} · ${scoreText(v)} · ${countChars(v.text).withSpace}자</p>
<div class="actions"><button type="button" class="btn" aria-label="v${v.no} 불러오기">이 버전 불러오기</button></div></div>`).join('') : '';
}

const showRestoreSummary = (message = '') => { $('restoreSummary').textContent = message; };

/** 번호만 같은 다른 작품의 이력이 펼쳐지지 않도록, 같은 작품일 때만 펼친 상태를 지킨다. */
function keepOpenWork(before, after) {
  const a = Lib.getWork(before, openId);
  const b = Lib.getWork(after, openId);
  if (!a || !b || a.title !== b.title || a.createdAt !== b.createdAt) openId = null;
}

function saveWork() {
  const { genre, text } = manuscriptSnapshot();
  if (!text.trim()) { showError('저장할 원고를 먼저 넣어 주세요.'); say('저장할 원고가 없습니다.'); return; }
  const title = titleOf();
  const result = diagnosis?.result;
  const library = Lib.upsertWork(state.library, { title, genre, text, score: result?.score ?? null, grade: result?.grade.label ?? null });
  const saved = commit({ library });
  const work = Lib.findByTitle(library, title);
  openId = work.id;
  $('undoLibBtn').hidden = true;
  showRestoreSummary();
  renderLibrary();
  say(saved.ok
    ? `저장했습니다 · ${work.title} v${Lib.latestVersion(work).no}`
    : `기기에 저장하지 못했습니다. ${saved.error} 이 창을 닫기 전에 JSON 백업을 내려받아 주세요.`);
}

function loadVersion(work, version) {
  setManuscript({ title: work.title, genre: work.genre, text: version.text });
  say(`불러왔습니다 · ${work.title} v${version.no}`);
}

function changeLibrary(library, message) {
  const before = state.library;
  const saved = commit({ library });
  keepOpenWork(before, library);
  showRestoreSummary();
  renderLibrary();
  say(saved.ok ? message : `${message} 다만 기기에 저장하지 못했습니다. ${saved.error}`);
  offerUndo('undoLibBtn', () => {
    keepOpenWork(state.library, before);
    const undone = commit({ library: before });
    showRestoreSummary();
    renderLibrary();
    say(undone.ok ? '방금 작업을 되돌렸습니다.' : `되돌렸지만 기기에 저장하지 못했습니다. ${undone.error}`);
  });
}

function restoreMessages({ mode, added, skipped, reissued, replaced }) {
  if (mode === 'overwrite') {
    return {
      message: `백업으로 전체 덮어썼습니다 · ${added}편(이전 ${replaced}편 대체). 되돌리기로 한 번 되살릴 수 있습니다.`,
      summary: `복원 결과 — 전체 덮어쓰기: 백업 ${added}편으로 바뀜(이전 ${replaced}편은 되돌리기 가능)`,
    };
  }
  return {
    message: `백업을 병합했습니다 · 추가 ${added}편 · 번호 재발급 ${reissued}편 · 건너뜀 ${skipped}편.`,
    summary: `복원 결과 — 추가 ${added}편${reissued ? `(새 번호 ${reissued}편)` : ''} · 건너뜀 ${skipped}편`,
  };
}

async function restoreBackup() {
  const fail = (message) => { say(message); showRestoreSummary(message); };
  const input = $('importJsonInput');
  const mode = document.querySelector('input[name="restoreMode"]:checked')?.value ?? 'merge';
  const file = input.files[0];
  if (!file) { fail('복원할 백업 파일을 먼저 골라 주세요.'); return; }
  let text;
  try { text = await readFileText(file); } catch { fail('백업 파일을 읽지 못했습니다.'); return; }
  const result = Lib.importBackup(text, state.library, mode);
  input.value = '';
  if (!result.ok) { fail(result.error); return; }
  const { message, summary } = restoreMessages(result);
  changeLibrary(result.library, message);
  showRestoreSummary(summary);
}

// ───────── 연결 ─────────

setupTheme();
setupTabs([$('modeRed'), $('modeMono'), $('modeDiff')]);
$('msGenre').value = state.settings.genre;

$('msInput').addEventListener('input', () => { showError(); $('undoInputBtn').hidden = true; onTextChanged(); });
$('msTitle').addEventListener('input', renderTitled);
$('msGenre').addEventListener('change', () => { commit({ settings: { ...state.settings, genre: $('msGenre').value } }); renderTitled(); });
$('analyzeBtn').addEventListener('click', analyze);
$('clearBtn').addEventListener('click', () => { setManuscript({ title: '', genre: $('msGenre').value, text: '' }); renderTitled(); $('msInput').focus(); });
$('fileInput').addEventListener('change', (ev) => loadTextFile(ev.target));
for (const [buttonId, sampleId] of [['sampleStory', 'story'], ['sampleEssay', 'essay']]) {
  $(buttonId).addEventListener('click', () => { setManuscript(SAMPLES.find((s) => s.id === sampleId)); renderTitled(); toast('(예시) 원고를 불러왔습니다.'); });
}

$('revisedFromOriginalBtn').addEventListener('click', bringOriginal);
$('diffCompareBtn').addEventListener('click', compareRevision);

// 비활성 단추는 눌림 이벤트를 내지 않으므로 감싼 영역에서 안내한다.
for (const gate of document.querySelectorAll('.gate')) {
  gate.addEventListener('click', () => { if (!diagnosis) { showError(NEED_DIAGNOSIS); toast(NEED_DIAGNOSIS); } });
}
const printMono = () => { if (diagnosis) window.print(); };
$('printBtn').addEventListener('click', printMono);
$('printExportBtn').addEventListener('click', printMono);
$('downloadRedBtn').addEventListener('click', () => {
  if (!diagnosis) return;
  downloadText(redFileName(titleOf(), ymd()), buildRedDocumentFile(exportInput()), 'text/html');
  toast('적색 표시본을 내려받았습니다.');
});
$('downloadMdBtn').addEventListener('click', () => {
  if (!diagnosis) return;
  downloadText(summaryFileName(titleOf(), ymd()), $('mdOut').value, 'text/markdown');
  toast('진단 요약을 내려받았습니다.');
});
$('copyMdBtn').addEventListener('click', async () => {
  if (!diagnosis) return;
  toast(await copyText($('mdOut').value) ? '진단 요약을 복사했습니다.' : '복사하지 못했습니다. 아래 칸에서 직접 복사해 주세요.');
});

$('saveBtn').addEventListener('click', saveWork);
$('libList').addEventListener('click', (ev) => {
  const item = ev.target.closest('.lib-item');
  if (!item) return;
  const work = Lib.getWork(state.library, item.dataset.id);
  if (ev.target.closest('[data-act=remove]')) {
    changeLibrary(Lib.removeWork(state.library, work.id), `삭제했습니다 · ${work.title}`);
    return;
  }
  openId = work.id;
  renderLibrary();
  // 카드를 누르면 이력만 펼치고, [열기]는 최신 원고까지 불러온다.
  if (ev.target.closest('[data-act=open]')) { loadVersion(work, Lib.latestVersion(work)); renderTitled(); }
});
$('verList').addEventListener('click', (ev) => {
  const item = ev.target.closest('.ver-item');
  if (!item || !ev.target.closest('button')) return;
  const work = Lib.getWork(state.library, openId);
  loadVersion(work, Lib.getVersion(work, item.dataset.ver));
  renderTitled();
});
$('exportJsonBtn').addEventListener('click', () => {
  downloadText(backupFileName(ymd()), JSON.stringify(Lib.exportBackup(state.library), null, 2), 'application/json');
  say('백업 파일을 내려받았습니다.');
});
$('importJsonBtn').addEventListener('click', restoreBackup);

// 다른 탭에서 저장한 작품을 이 탭의 옛 목록으로 덮어쓰지 않는다.
window.addEventListener('storage', (ev) => {
  if (ev.key !== STORE_KEY) return;
  const before = state.library;
  state = readStore();
  keepOpenWork(before, state.library);
  $('undoLibBtn').hidden = true;
  showRestoreSummary();
  renderLibrary();
});

renderStats();
renderLibrary();
registerServiceWorker();
