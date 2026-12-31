import test from 'node:test';
import assert from 'node:assert/strict';
import { read, exists, walk, FORBIDDEN, FALSE_CLAIMS } from './helpers.mjs';
import { SLOTS, WORKS, TIMELINE, VOCATIONS, ABOUT_CARDS } from '../js/data/archive.js';

const index = read('index.html');
const studio = read('studio.html');
const pages = { 'index.html': index, 'studio.html': studio };
const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";
const ids = (h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

const INDEX_IDS = ['siteHeader', 'themeToggle', 'hero', 'heroName', 'heroRole', 'about', 'works', 'books', 'timeline', 'vocation', 'studioCta', 'siteFooter'];
const STUDIO_IDS = ['studioHeader', 'privacyNote', 'msTitle', 'msGenre', 'msInput', 'fileInput', 'sampleStory', 'sampleEssay', 'analyzeBtn', 'clearBtn', 'inputError',
  'statWithSpace', 'statWithoutSpace', 'statSheets', 'statSheetsCeil', 'statSentences', 'statParagraphs', 'aiScore', 'aiGrade', 'scoreBar', 'metricList', 'evidenceList', 'suggestList',
  'modeRed', 'modeMono', 'modeDiff', 'panelRed', 'panelMono', 'panelDiff', 'docRed', 'docMono', 'printBtn', 'printArea', 'revisedInput', 'revisedFromOriginalBtn', 'diffCompareBtn', 'diffStats', 'diffLeft', 'diffRight',
  'downloadRedBtn', 'mdOut', 'copyMdBtn', 'downloadMdBtn', 'saveBtn', 'libState', 'libCount', 'libList', 'verList', 'exportJsonBtn', 'importJsonInput', 'importJsonBtn', 'restoreMerge', 'restoreOverwrite', 'restoreSummary', 'toast'];

for (const [name, html] of Object.entries(pages)) {
  test(`${name}: noindex, nofollow`, () => assert.match(html, /<meta name="robots" content="noindex, nofollow">/));
  test(`${name}: CSP 가 지시와 같다`, () => { assert.ok(html.includes(`content="${CSP}"`)); assert.doesNotMatch(html, /frame-ancestors/); });
  test(`${name}: 외부 자원 0`, () => assert.doesNotMatch(html, /<script[^>]+src="http|<link[^>]+href="http|<img|<iframe|@import/));
  test(`${name}: 인라인 script·style·이벤트 속성 0`, () => assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|<style|\sstyle="|\son\w+="/));
  test(`${name}: id 중복 0`, () => { const all = ids(html); assert.equal(new Set(all).size, all.length); });
  test(`${name}: 외부 링크는 새 창과 noopener noreferrer`, () => { for (const [a] of html.matchAll(/<a [^>]*href="https?:[^>]*>/g)) assert.match(a, /target="_blank" rel="noopener noreferrer"/); });
  test(`${name}: 참조한 로컬 파일이 모두 있다`, () => { for (const m of html.matchAll(/(?:src|href)="(?!http|#)([^"]+)"/g)) assert.ok(exists(m[1]), m[1]); });
  test(`${name}: 절대 경로 0`, () => assert.doesNotMatch(html, /(?:src|href)="\//));
}
test('index 필수 id', () => { const s = new Set(ids(index)); for (const id of INDEX_IDS) assert.ok(s.has(id), id); });
test('studio 필수 id', () => { const s = new Set(ids(studio)); for (const id of STUDIO_IDS) assert.ok(s.has(id), id); });
test('studio 스크립트가 찾는 id 가 모두 있다', () => {
  const s = new Set(ids(studio)); for (const f of ['js/studio.js', 'js/dom.js']) for (const m of read(f).matchAll(/\$\('([\w]+)'\)/g)) assert.ok(s.has(m[1]), m[1]);
});
test('이름과 역할 표기', () => { assert.match(index, /id="heroName">한경동</); assert.equal(/id="heroRole">(.*?)<\/p>/.exec(index)[1].replace(/<[^>]+>/g, ''), '시낭송가 · 시낭송 지도강사 · 명리 상담 마스터 무극 선인'); });
test('아카이브 링크 7개', () => {
  for (const url of ['https://hansoltalk.kr/', 'https://hansoltalk.kr/philosophy/', 'https://hansoltalk.kr/wind/', 'https://gdhan77-cell.github.io/hansol-bookshop/', 'https://blog.naver.com/gdhan7', 'https://gdhan77-cell.github.io/hansol-recite-studio/', 'https://gdhan77-cell.github.io/hansol-myeongni-academy/']) {
    assert.ok(index.includes(`class="work-link" href="${url}"`), url);
  }
});
test('카드·연표·활동 개수', () => { assert.ok(WORKS.length >= 7 && ABOUT_CARDS.length >= 4); assert.equal(TIMELINE.length, 7); assert.equal(VOCATIONS.length, 4); });
test('연표 날짜는 확인된 것만', () => assert.deepEqual(TIMELINE.map((t) => t.date), ['2026.11.26', '2026.11.29', '2026.11~12', '2026.12', '2026.12.24', '2026.12.28', '2026.12.29']));
test('정적 본문은 데이터 빌더의 출력과 같다', () => { for (const [id, build] of Object.entries(SLOTS)) assert.ok(index.includes(`id="${id}"`) && index.includes(build()), id); });
test('아카데미는 비공개 베타 배지', () => {
  assert.match(index, /비공개 베타 · 정식 개설 전/);
  assert.match(read('js/data/archive.js'), /badge: '비공개 베타 · 정식 개설 전'/);
  assert.doesNotMatch(index, /(?<!비)공개 베타/);
  assert.doesNotMatch(read('js/data/archive.js'), /(?<!비)공개 베타/);
});
test('두 화면이 서로 이어진다', () => { assert.match(index, /href="studio\.html">적색 퇴고 스튜디오 열기/); assert.match(studio, /href="index\.html">← 작가 아카이브/); });
test('안내 문구', () => { assert.match(index, /원고는 이 브라우저 밖으로 나가지 않습니다/); assert.match(studio, /id="privacyNote">[^<]*전송되지 않습니다/); });
test('파일 형식 제한', () => assert.match(studio, /accept="\.txt,\.md,\.markdown,text\/plain,text\/markdown"/));
test('기본 탭은 적색', () => assert.match(studio, /id="modeRed"[^>]*aria-selected="true"/));
test('복원 방식은 병합이 기본', () => {
  const radios = [...studio.matchAll(/<input type="radio" name="restoreMode"[^>]*>/g)].map((m) => m[0]);
  assert.equal(radios.length, 2);
  assert.match(radios[0], /id="restoreMerge" value="merge"[^>]*\schecked>/);
  assert.match(radios[1], /id="restoreOverwrite" value="overwrite"/); assert.doesNotMatch(radios[1], /\schecked/);
  assert.match(studio, /<legend>복원 방식<\/legend>/);
  for (const id of ['restoreMerge', 'restoreOverwrite']) assert.ok(studio.includes(`<label for="${id}">`), id);
});
test('복원 요약은 aria-live', () => assert.match(studio, /id="restoreSummary"[^>]*aria-live="polite"/));
test('옛 복원 안내가 남아 있지 않다', () => assert.doesNotMatch(studio, /번호가 같은 작품은 백업 파일의 내용으로 바뀝니다/));
test('내보내기 단추는 처음에 비활성', () => { for (const id of ['downloadRedBtn', 'printBtn', 'copyMdBtn', 'downloadMdBtn']) assert.match(studio, new RegExp(`id="${id}"[^>]*disabled`)); });

test('테스트 밖의 모든 글 파일에 금지어 0', () => {
  for (const f of walk().filter((p) => !p.startsWith('tests/') && !p.endsWith('.png'))) assert.doesNotMatch(read(f), FORBIDDEN, f);
});
test('확인되지 않은 자랑 문구 0', () => { for (const f of ['index.html', 'studio.html', 'js/data/archive.js']) assert.doesNotMatch(read(f), FALSE_CLAIMS); });
test('네트워크 호출 코드 0', () => { for (const f of walk('js').concat('sw.js')) assert.doesNotMatch(read(f), /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\s*\(/, f); });
test('CSS 외부 요청 0', () => { for (const f of walk('css')) assert.doesNotMatch(read(f), /url\(|@import|@font-face/); });
test('CSS 디자인 토큰', () => { for (const f of walk('css')) for (const t of ['--paper:#F6F0E4', '--ink:#1F1A15', '--night:#2B1D15', '--gold:#B8923A', '--seal:#8E2F22', '--red:#C62828']) assert.ok(read(f).includes(t)); });
test('적색 표시 색', () => assert.match(read('css/studio.css'), /mark\.hl[^{]*\{color:#C62828/));
test('인쇄 때 #printArea 만 남긴다', () => assert.match(read('css/studio.css'), /body>\*:not\(#printArea\)\{display:none!important\}/));
test('서비스 워커 캐시 이름과 목록', () => {
  const sw = read('sw.js'); assert.match(sw, /const CACHE = 'hansol-writer-v1\.1\.1'/);
  const list = [...sw.matchAll(/'\.\/([\w./-]+\.\w+)'/g)].map((m) => m[1]);
  for (const f of list) assert.ok(exists(f), f);
  for (const f of [...walk('js'), ...walk('css'), ...walk('icons'), 'index.html', 'studio.html']) assert.ok(list.includes(f), f);
});
test('manifest', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.deepEqual([m.name, m.short_name, m.start_url, m.scope, m.display, m.theme_color, m.background_color], ['한솔 작가 아카이브', '한솔 작가', './index.html', './', 'standalone', '#2B1D15', '#F6F0E4']);
  for (const i of m.icons) assert.ok(exists(i.src));
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
});
test('robots.txt', () => assert.equal(read('robots.txt').trim(), 'User-agent: *\nDisallow: /'));
test('외부 패키지 0', () => { const p = JSON.parse(read('package.json')); assert.equal(p.type, 'module'); assert.equal(p.version, '1.1.1'); assert.equal(p.scripts.test, 'node --test tests/'); assert.ok(!p.dependencies && !p.devDependencies); });
