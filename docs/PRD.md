# PRD — 한솔 작가 아카이브 · 적색 퇴고 스튜디오 v1.1

상태: 구현 완료 (공개 배포는 하지 않음)

## 목적

- 작가의 공개된 활동을 한 화면에서 보여 준다.
- 작가가 원고를 밖으로 보내지 않고 AI 티를 점검하고 고친다.

## 요구 사항

| 영역 | 내용 | 상태 |
|---|---|---|
| 아카이브 | 소개, 카드 7개, 책장 2권, 연표 7개, 활동의 결 4개, 스튜디오 안내 | 완료 |
| 진단 | 5지표, 가중 합계, 등급, 근거, 제안 | 완료 |
| 표시본 | 적색 `#C62828`, 흑백, 어절 비교 | 완료 |
| 내보내기 | 자체 완결 HTML, 인쇄, Markdown | 완료 |
| 보관함 | 버전 이력, JSON 백업, 복원(기본 병합·전체 덮어쓰기), 복원 결과 요약, 되돌리기 | 완료 |
| 공통 | 390·1280 폭, 키보드 탭, 어두운 화면, 오프라인 | 완료 |

## 데이터 모델

```text
localStorage hansol_writer_v1
  { library: { seq, works: [Work] }, settings: { genre } }
Work    { id:'w1', title, genre, createdAt, updatedAt, verSeq, versions:[Version] }
Version { id:'v1', no, at, text, score|null, grade|null }

localStorage hansol_writer_theme     'light' | 'dark'
localStorage hansol_writer_v1.broken 읽지 못한 저장본의 원문

백업 { app:'hansol-writer-studio', schema:1, exportedAt, works:[Work] }

importBackup(jsonText, currentLib, mode = 'merge')   mode: 'merge' | 'overwrite'
  성공 { ok:true, mode, library, added, skipped, reissued, replaced }
  실패 { ok:false, error }   보관함은 바뀌지 않는다
```

백업 형식은 v1.0과 같다(`schema: 1`). v1.1에서 반환 필드 `mode`·`skipped`·`reissued` 가 늘었고, `replaced` 는 전체 덮어쓰기로 대체된 이 기기의 작품 수를 뜻한다. 병합에서는 늘 0이다.

## 모듈 경계

- `js/core/*`: 화면을 모르는 모듈. Node에서 그대로 불러온다. 저장소는 `storage.js` 만 다룬다.
- `js/data/*`: 아카이브 데이터와 예시 원고. `archive.js` 의 빌더가 정적 본문과 화면 렌더를 함께 책임진다.
- `js/dom.js`: 복사, 내려받기, 파일 읽기, 탭, 알림, 화면 테마.
- `js/studio.js`: 화면 연결. 상태 변경과 저장은 `commit()` 한 곳을 지난다.

## 주요 id

- 아카이브: `siteHeader` `themeToggle` `hero` `heroName` `heroRole` `about` `works` `books` `timeline` `vocation` `studioCta` `siteFooter`
- 입력: `privacyNote` `msTitle` `msGenre` `msInput` `fileInput` `sampleStory` `sampleEssay` `analyzeBtn` `clearBtn` `inputError` `statWithSpace` `statWithoutSpace` `statSheets` `statSheetsCeil` `statSentences` `statParagraphs`
- 진단: `aiScore` `aiGrade` `scoreBar` `metricList` `evidenceList` `suggestList`
- 표시본: `modeRed` `modeMono` `modeDiff` `panelRed` `panelMono` `panelDiff` `docRed` `docMono` `printBtn` `printArea` `revisedInput` `revisedFromOriginalBtn` `diffCompareBtn` `diffStats` `diffLeft` `diffRight`
- 내보내기: `downloadRedBtn` `printExportBtn` `mdOut` `copyMdBtn` `downloadMdBtn`
- 보관함: `saveBtn` `libState` `libCount` `libList` `verList` `exportJsonBtn` `importJsonInput` `importJsonBtn` `restoreMerge` `restoreOverwrite` `restoreSummary` `toast`
- 추가한 되돌리기: `undoInputBtn` `undoRevisedBtn` `undoLibBtn`

## 한계

규칙 진단은 참고용이다. 기기 간 동기화와 접근 제한은 없다. 자세한 내용은 README의 한계 절을 따른다.
