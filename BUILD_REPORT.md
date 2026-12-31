# BUILD_REPORT — 한솔 작가 아카이브 · 적색 퇴고 스튜디오 v1.0.0

작성일 2026-12-30. GitHub 푸시·저장소 생성·배포는 하지 않았습니다.

## 구현 요약

- `index.html`: 소개, 저작 카드 7개, 책장 2권, 연표 7개와 골라 보기, 활동의 결 4개, 스튜디오 안내
- `studio.html`: 5지표 진단, 적색·흑백·비교 보기, 내보내기 3종, 버전 보관함과 백업
- 오프라인 동작, 어두운 화면, 키보드 탭 이동 지원

## 테스트

`node --test tests/` (Node 20.20.2): **204개 중 204개 통과, 실패 0**

| 시험 글 | 점수 | 등급 | 적색 표시 |
|---|---:|---|---:|
| (예시) 단편 · 겨울 우체국 | 86 | 매우 높음 | 56 |
| (예시) 에세이 · 창가의 오후 | 51 | 주의 | 24 |
| 사람의 결 시험용 글 | 10 | 자연스러움 | 0 |

50,000자 진단은 개발 환경에서 약 3~31ms 걸렸습니다.

## 브라우저 점검

Playwright Chromium으로 `/hansol-writer-studio/` 하위 경로에서 실제로 눌러 확인했습니다.

| 항목 | 390×844 | 1280×800 |
|---|---|---|
| 가로 넘침 (두 화면, 스튜디오는 세 보기 모두) | 0 | 0 |
| 콘솔 오류 | 0 | 0 |
| 외부 요청 | 0 | 0 |
| 48px 미만 단추·입력칸 | 0 | 0 |
| `#docRed mark.hl` 글자색 (어두운 화면 포함) | `rgb(198, 40, 40)` | `rgb(198, 40, 40)` |
| `#docMono mark` | 0개 | 0개 |

함께 확인한 것: 비활성 내보내기 안내, 저장·버전 추가·새로고침 뒤 유지·삭제·되돌리기, 백업 왕복, 깨진 저장본 보관, 저장 실패 안내, 2MB 초과 안내, 인쇄용 PDF 출력, 오프라인 재접속과 진단.

## 마무리 체크

- [x] 테스트 전부 통과
- [x] 앱 파일과 문서의 금지어 0건 (검출용 정규식이 있는 `tests/` 제외)
- [x] 외부 요청 0, `connect-src 'none'`
- [x] 두 HTML `noindex, nofollow`, CSP에 `frame-ancestors` 없음
- [x] 두 화면 크기에서 오류 0·가로 넘침 0
- [x] tar와 BUILD_REPORT 묶음

## 지시와 다르게 한 부분

1. **인쇄 단추 id**: 지시에는 `#printBtn` 이 흑백 패널과 내보내기 양쪽에 있습니다. id는 한 번만 쓸 수 있어 흑백 패널에 `#printBtn`, 내보내기에 `#printExportBtn` 을 두었습니다. `#printBtn` 을 누르는 점검은 먼저 `#modeMono` 를 눌러야 합니다.
2. **문단 안 줄바꿈**: "줄바꿈은 문단으로"와 "문단은 빈 줄 기준"이 서로 달라, 빈 줄만 문단으로 나누고 한 줄 바꿈은 `<br>` 로 살렸습니다. 시의 행이 유지되고 문단 수가 통계와 같습니다.
3. **비활성 단추 안내**: `disabled` 단추는 눌림을 받지 않아, 단추를 감싼 영역이 안내를 띄웁니다.
4. **진단 뒤 원고 수정**: 옛 결과가 새 원고의 결과로 나가지 않도록 내보내기를 다시 잠급니다.
5. **더한 기능**: 비우기·덮어쓰기·삭제·복원 직후의 되돌리기 단추, 선택 링크 3개("더 둘러보기").
6. **아카데미 표기**: 아카데미 본체의 표기(내부 준비 · 비공개 베타)에 맞춰 `비공개 베타 · 정식 개설 전` 으로 통일했습니다. (2026-12-31 정정 — 처음에 공개로 잘못 적은 것을 고침)
7. **파일 추가**: `tests/helpers.mjs` (테스트 공용 도구). 인쇄 규칙은 `css/studio.css` 안에 두었습니다.

## 알려진 한계

- **다른 기기 백업**: 번호(id)가 결정적 일련번호라 기기마다 `w1` 부터 시작합니다. "같은 id는 가져온 쪽으로 대체" 규칙 때문에 다른 기기의 백업이 무관한 작품을 바꿀 수 있습니다. 화면 안내와 되돌리기를 넣었고, 근본 해결은 v1.1에 적었습니다.
- **localStorage 공유**: 같은 `github.io` 도메인의 다른 앱도 저장소를 읽을 수 있습니다.
- **사파리**: iOS·사파리 16.4 이상이 필요합니다.
- **자동 점검의 파일명**: 로캘이 UTF-8이 아닌 Linux의 Chromium에서는 한글 파일명이 `download` 로 보입니다. `LANG=C.UTF-8` 로 실행하면 지정한 이름이 나옵니다.
- 규칙 진단은 참고용이며 작성자를 판별하지 않습니다.

## 남은 일

- 실제 iPhone·Android 휴대폰과 프린터에서 확인
- 유튜브 안내 영상 링크 직접 확인 (자동 점검에는 요청 제한 응답 429가 돌아왔고, 나머지 외부 링크 9개는 200)
- 저장소 생성과 배포 (작가님이 직접)

## 파일 목록

38개, 합계 318,019바이트 (이 보고서 제외)

| 파일 | 바이트 |
|---|---:|
| `README.md` | 4,648 |
| `css/archive.css` | 9,937 |
| `css/studio.css` | 10,549 |
| `docs/PRD.md` | 2,849 |
| `docs/roadmap.md` | 456 |
| `icons/icon-192.png` | 19,663 |
| `icons/icon-512.png` | 66,751 |
| `icons/icon-maskable-512.png` | 62,757 |
| `index.html` | 14,875 |
| `js/archive.js` | 891 |
| `js/core/diagnose.js` | 15,983 |
| `js/core/diff.js` | 4,796 |
| `js/core/export.js` | 4,862 |
| `js/core/format.js` | 1,858 |
| `js/core/lexicon.js` | 5,312 |
| `js/core/library.js` | 5,509 |
| `js/core/markup.js` | 2,045 |
| `js/core/storage.js` | 1,435 |
| `js/data/archive.js` | 8,334 |
| `js/data/samples.js` | 3,043 |
| `js/dom.js` | 3,266 |
| `js/studio.js` | 17,603 |
| `manifest.webmanifest` | 640 |
| `package.json` | 278 |
| `robots.txt` | 26 |
| `studio.html` | 9,698 |
| `sw.js` | 1,914 |
| `tests/diagnose.test.mjs` | 8,690 |
| `tests/diff.test.mjs` | 2,653 |
| `tests/export.test.mjs` | 2,824 |
| `tests/format.test.mjs` | 2,033 |
| `tests/helpers.mjs` | 2,301 |
| `tests/html.test.mjs` | 7,695 |
| `tests/lexicon.test.mjs` | 1,827 |
| `tests/library.test.mjs` | 4,636 |
| `tests/markup.test.mjs` | 2,566 |
| `tests/samples.test.mjs` | 1,171 |
| `tests/storage.test.mjs` | 1,645 |
