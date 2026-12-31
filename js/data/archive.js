// 작가 소개·저작·연표 데이터와 HTML 문자열 빌더 (DOM 없음)
// 사실은 모두 공개 자료 정본에 있는 것만 쓴다. index.html 의 정적 본문은 이 빌더의 출력과 같다(테스트로 확인).
import { escapeHtml as e } from '../core/markup.js';

export const ABOUT_PARAGRAPHS = [
  '한솔 한경동은 시낭송가이자 시낭송 지도강사이며, 명리 상담 마스터 ‘무극 선인’입니다. 명리·시낭송·문학·인문이 만나는 공간, 한솔 토크 살롱을 엽니다.',
  '「상상나래시낭송교육원」과 「상상속시낭송회」를 운영하며 시낭송과 표준발음법을 가르칩니다. 전국 시낭송대회의 무대에서 심사와 지도를 맡아 왔습니다.',
  '한솔 명리상담소에서는 ‘무극 선인’의 이름으로 사주를 읽습니다. 네이버 블로그 「소통과 화해 — 입술을 건너온 행복」에는 시·소설·평론·웹소설을 쓰고, 시낭송대회 일정과 낭송 자료를 정리해 나눕니다.',
  '‘스파에듀 라이브클래스’ 대표로 강의를 이끌며, 글로벌사이버대학교 동양학과에서 동양학을 공부하고 있습니다. 서울디지털대학교 문예창작학과 교수진에게 문학을 배웠습니다.',
];

export const ABOUT_CARDS = [
  { mark: '聲', title: '시낭송', text: '시낭송 지도와 표준발음법. 「상상나래시낭송교육원」과 「상상속시낭송회」를 운영합니다.' },
  { mark: '命', title: '명리', text: '한솔 명리상담소에서 ‘무극 선인’의 이름으로 사주를 읽습니다.' },
  { mark: '文', title: '문학', text: '시·소설·평론·웹소설을 쓰고, 철학 에세이 2종을 펴냈습니다.' },
  { mark: '學', title: '교육과 공부', text: '‘스파에듀 라이브클래스’ 대표이며, 동양학을 공부하고 있습니다.' },
];

export const DOMAINS = [
  ['命', '명리'], ['聲', '낭송 & 낭독'], ['文', '창작'], ['評', '평론'], ['劇', '시극'], ['癒', '시치유'], ['學', '인문학공부'],
];

export const WORKS = [
  { kind: '대표 홈페이지', title: '한솔 토크 살롱', url: 'https://hansoltalk.kr/', text: '명리·시낭송·문학·인문 공간. 일곱 개의 문을 단 대표 홈페이지입니다.', cta: '살롱 둘러보기' },
  { kind: '철학 에세이', title: '『바람의 정원, 철학을 걷다』', url: 'https://hansoltalk.kr/philosophy/', text: '나를 묻고 관계·세상·계절·삶을 차분히 걷는 에세이. 5부 100편.', cta: '책 페이지로' },
  { kind: '철학 에세이', title: '『바람이 분다, 생각해야겠다』', url: 'https://hansoltalk.kr/wind/', text: '시 한 편과 철학자 한 사람을 나란히 놓고 ‘오늘 밤의 질문’으로 닫는 에세이. 6부 110편.', cta: '책 페이지로' },
  { kind: '서점', title: '한솔 통합 서점', url: 'https://gdhan77-cell.github.io/hansol-bookshop/', text: '두 철학 에세이와 준비 중인 책까지, 한경동의 책을 한곳에 모았습니다.', cta: '서점 가기' },
  { kind: '블로그 연재', title: '소통과 화해 — 입술을 건너온 행복', url: 'https://blog.naver.com/gdhan7', text: '『바람의 정원』 60일주 낭송 평론 연재, 전국 시낭송대회 일정, 낭송 자료를 담은 네이버 블로그입니다.', cta: '블로그 읽기' },
  { kind: '낭송 도구', title: '한솔 시낭송 스튜디오', url: 'https://gdhan77-cell.github.io/hansol-recite-studio/', text: '브라우저에서 바로 쓰는 시낭송 영상·디카시·낭송 코칭 도구입니다.', cta: '스튜디오 열기' },
  { kind: '명리 강의', title: '한솔 명리 아카데미', url: 'https://gdhan77-cell.github.io/hansol-myeongni-academy/', text: '‘사주를 읽는 첫 문장’. 초급부터 실전까지 6단계 커리큘럼을 안내합니다.', cta: '안내 보기', badge: '비공개 베타 · 정식 개설 전' },
];

export const MORE_LINKS = [
  { title: '한솔 시낭송·표준발음 연습실', url: 'https://hansoltalk.kr/practice/' },
  { title: '한솔 명리 AI 사주', url: 'https://gdhan77-cell.github.io/hansol-saju/' },
  { title: '유튜브 안내 영상', url: 'https://youtu.be/8zxLNjyrISw' },
];

export const BOOKS = [
  { tone: 'night', title: '바람의 정원, 철학을 걷다', parts: '5부 100편', url: 'https://hansoltalk.kr/philosophy/' },
  { tone: 'seal', title: '바람이 분다, 생각해야겠다', parts: '6부 110편', url: 'https://hansoltalk.kr/wind/' },
];

export const TIMELINE = [
  { date: '2026.11.26', group: 'salon', title: '한솔 토크 살롱 개소', text: '명리·시낭송·문학·인문의 일곱 문을 열었습니다.' },
  { date: '2026.11.29', group: 'salon', title: '한솔 토크 살롱 HTTPS 적용', text: '살롱 홈페이지에 보안 연결을 적용했습니다.' },
  { date: '2026.11~12', group: 'writing', title: '『바람의 정원』 60일주 낭송 평론 시리즈 연재·완간', text: '60일주를 시로 읽는 연재를 74편으로 마쳤습니다.' },
  { date: '2026.12', group: 'writing', title: '유튜브 ‘한경동 시낭송 TV’ 영상 공개', text: '시낭송 영상을 유튜브에 공개했습니다.' },
  { date: '2026.12.24', group: 'writing', title: '『바람의 정원』 연재 공개 범위 정리', text: '연재 74편 중 71~75회만 공개로 남겨 두었습니다.' },
  { date: '2026.12.28', group: 'tool', title: '한솔 시낭송 스튜디오 공개', text: '낭송 영상과 디카시를 브라우저에서 만드는 도구입니다.' },
  { date: '2026.12.29', group: 'tool', title: '한솔 명리 아카데미 비공개 베타 준비', text: '정식 개설 전, 커리큘럼을 먼저 안내합니다.' },
];

export const VOCATIONS = [
  { title: '시낭송 지도', text: '「상상나래시낭송교육원」과 「상상속시낭송회」에서 낭송과 표준발음을 나눕니다.' },
  { title: '대회 심사와 지도', text: '전국 시낭송대회의 무대에서 심사와 지도를 맡아 왔습니다.' },
  { title: '명리 상담', text: '한솔 명리상담소에서 ‘무극 선인’의 이름으로 사주를 읽습니다.' },
  { title: '글쓰기와 나눔', text: '철학 에세이를 쓰고, 블로그에 작품과 낭송 자료를 나눕니다.' },
];

const EXT = 'target="_blank" rel="noopener noreferrer"';

export const buildAbout = () => ABOUT_PARAGRAPHS.map((p) => `<p>${e(p)}</p>`).join('\n');

export const buildAboutCards = () => ABOUT_CARDS.map((c) =>
  `<article class="about-card"><span class="about-mark" aria-hidden="true">${e(c.mark)}</span><div><h3>${e(c.title)}</h3><p>${e(c.text)}</p></div></article>`).join('\n');

export const buildDomains = () => DOMAINS.map(([mark, name]) =>
  `<li><span lang="zh-Hant" aria-hidden="true">${e(mark)}</span>${e(name)}</li>`).join('\n');

export const buildWorks = () => WORKS.map((w) =>
  `<article class="work-card"><p class="work-kind">${e(w.kind)}</p><h3>${e(w.title)}</h3>${w.badge ? `<p class="badge">${e(w.badge)}</p>` : ''}<p class="work-text">${e(w.text)}</p><a class="work-link" href="${e(w.url)}" ${EXT} aria-label="${e(w.title)} ${e(w.cta)} (새 창)">${e(w.cta)}</a></article>`).join('\n');

export const buildMoreLinks = () => MORE_LINKS.map((l) =>
  `<li><a href="${e(l.url)}" ${EXT}>${e(l.title)}</a></li>`).join('\n');

export const buildBooks = () => BOOKS.map((b) =>
  `<a class="book book-${e(b.tone)}" href="${e(b.url)}" ${EXT} aria-label="${e(b.title)}, ${e(b.parts)} 책 페이지 (새 창)"><span class="book-title">${e(b.title)}</span><span class="book-parts">${e(b.parts)}</span></a>`).join('\n');

export const buildTimeline = () => TIMELINE.map((t) =>
  `<li class="tl-item" data-group="${e(t.group)}"><span class="tl-date">${e(t.date)}</span><div><h3>${e(t.title)}</h3><p>${e(t.text)}</p></div></li>`).join('\n');

export const buildVocations = () => VOCATIONS.map((v) =>
  `<article class="vocation-item"><h4>${e(v.title)}</h4><p>${e(v.text)}</p></article>`).join('\n');

/** 렌더할 자리(id) → 빌더 */
export const SLOTS = {
  aboutText: buildAbout, aboutCards: buildAboutCards, domainList: buildDomains, workList: buildWorks,
  moreLinks: buildMoreLinks, bookShelf: buildBooks, timelineList: buildTimeline, vocationList: buildVocations,
};
