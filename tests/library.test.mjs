import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/core/library.js';
import { NOW } from './helpers.mjs';

const add = (lib, title, text, extra = {}) => L.upsertWork(lib, { title, genre: '에세이', text, score: 40, grade: '주의', ...extra }, NOW);
const base = () => add(add(L.createLibrary(), '봄', '하나'), '여름', '둘');
const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };
const backup = (lib, patch = {}) => JSON.stringify({ ...L.exportBackup(lib, NOW), ...patch });

const lib = (...pairs) => pairs.reduce((l, [title, text]) => add(l, title, text), L.createLibrary());
const counts = ({ mode, added, skipped, reissued, replaced }) => ({ mode, added, skipped, reissued, replaced });
const renumber = (l, id) => ({ seq: Number(id.slice(1)), works: [{ ...l.works[0], id }] });
const titles = (l) => l.works.map((w) => w.title);
const MODES = ['merge', 'overwrite'];

test('빈 보관함', () => { assert.equal(L.workCount(L.createLibrary()), 0); assert.equal(L.versionCount(L.createLibrary()), 0); });
test('작품 추가와 결정적 id', () => assert.deepEqual(base().works.map((w) => w.id), ['w1', 'w2']));
test('같은 제목은 새 버전', () => { const l = add(base(), ' 봄 ', '하나 둘'); assert.equal(L.workCount(l), 2); assert.deepEqual(l.works[0].versions.map((v) => v.id), ['v1', 'v2']); });
test('같은 내용은 버전을 늘리지 않고 시각만 갱신', () => {
  const l = L.upsertWork(base(), { title: '봄', genre: '시', text: '하나' }, '2027-01-01T00:00:00.000Z');
  assert.equal(l.works[0].versions.length, 1); assert.equal(l.works[0].updatedAt, '2027-01-01T00:00:00.000Z'); assert.equal(l.works[0].versions[0].score, 40);
});
test('버전은 50개까지, 오래된 것부터 버린다', () => {
  let l = L.createLibrary(); for (let i = 1; i <= 53; i += 1) l = add(l, '봄', `글 ${i}`);
  assert.equal(l.works[0].versions.length, 50); assert.equal(l.works[0].versions[0].no, 4); assert.equal(L.latestVersion(l.works[0]).id, 'v53');
});
test('제목 없는 저장', () => assert.equal(add(L.createLibrary(), '  ', '글').works[0].title, '제목 없음'));
test('삭제', () => { const l = L.removeWork(base(), 'w1'); assert.equal(L.getWork(l, 'w1'), null); assert.equal(L.workCount(l), 1); });
test('삭제한 id 를 다시 쓰지 않는다', () => assert.equal(add(L.removeWork(base(), 'w2'), '가을', '셋').works.at(-1).id, 'w3'));
test('버전 불러오기', () => { const w = add(base(), '봄', '둘').works[0]; assert.equal(L.getVersion(w, 'v1').text, '하나'); assert.equal(L.getVersion(w, 'v9'), null); assert.equal(L.getVersion(null, 'v1'), null); });
test('작품·버전 수', () => { const l = add(base(), '봄', '둘'); assert.deepEqual([L.workCount(l), L.versionCount(l)], [2, 3]); });
test('백업 구조', () => { const b = L.exportBackup(base(), NOW); assert.deepEqual([b.app, b.schema, b.exportedAt, b.works.length], ['hansol-writer-studio', 1, NOW, 2]); });
test('백업 왕복', () => { const l = add(base(), '봄', '둘'); const r = L.importBackup(backup(l), L.createLibrary()); assert.ok(r.ok); assert.deepEqual(r.library, l); });
test('BOM 이 붙은 백업도 읽는다', () => assert.ok(L.importBackup(`\uFEFF${backup(base())}`).ok));
test('기본 병합은 같은 id 의 기존 작품을 지키고 백업 작품에 새 번호를 준다', () => {
  const mine = add(L.createLibrary(), '내 글', '내용'); const r = L.importBackup(backup(base()), mine);
  assert.deepEqual(r.library.works.map((w) => [w.id, w.title]), [['w1', '내 글'], ['w3', '봄'], ['w2', '여름']]);
  assert.deepEqual(counts(r), { mode: 'merge', added: 2, skipped: 0, reissued: 1, replaced: 0 });
});
test('복원 뒤 새 작품 id 가 겹치지 않는다', () => { const r = L.importBackup(backup(base())); assert.equal(add(r.library, '가을', '셋').works.at(-1).id, 'w3'); });
test('잘못된 JSON 거부', () => assert.deepEqual(L.importBackup('{'), { ok: false, error: '백업 파일 형식이 아닙니다.' }));
test('다른 앱의 백업 거부', () => assert.equal(L.importBackup(backup(base(), { app: 'x' })).error, '백업 파일 형식이 아닙니다.'));
test('다른 버전 거부', () => assert.equal(L.importBackup(backup(base(), { schema: 2 })).error, '지원하지 않는 백업 버전입니다.'));
test('깨진 작품 자료 거부', () => {
  for (const works of [null, [null], [{ id: 'w1', title: '가', versions: [] }], [{ id: '"><img>', title: '가', versions: [{ no: 1, at: NOW, text: '' }] }], [{ id: 'w1', title: '가', versions: [{ no: 1, at: NOW, text: 5 }] }]]) {
    assert.equal(L.importBackup(backup(base(), { works })).ok, false);
  }
});
test('원본은 바뀌지 않는다', () => {
  const l = freeze(base()); add(l, '봄', '새 글'); add(l, '봄', '하나'); L.removeWork(l, 'w1'); L.importBackup(backup(l), l);
  assert.deepEqual(l, base());
});
test('저장본 되살리기', () => { assert.deepEqual(L.reviveLibrary(JSON.parse(JSON.stringify(base()))), base()); assert.equal(L.reviveLibrary({}), null); assert.equal(L.reviveLibrary(null), null); });

// ───────── v1.1 복원: 병합 ─────────

test('병합: id 충돌이면 기존 w1 을 지키고 백업 작품을 새 번호로 더한다', () => {
  const mine = lib(['봄', '하나']); const theirs = lib(['바다', '파도'], ['바다', '파도 둘']);
  const r = L.importBackup(backup(theirs), mine);
  assert.deepEqual(counts(r), { mode: 'merge', added: 1, skipped: 0, reissued: 1, replaced: 0 });
  assert.deepEqual(r.library.works, [mine.works[0], { ...theirs.works[0], id: 'w2' }]); // 버전·시각·점수도 그대로
});
test('병합: 다중 충돌은 w3·w4, 다음 새 작품은 w5', () => {
  const mine = base(); const r = L.importBackup(backup(lib(['바다', '파도'], ['산', '바위'])), mine);
  assert.deepEqual(r.library.works.map((w) => w.id), ['w1', 'w2', 'w3', 'w4']); assert.deepEqual(r.library.works.slice(0, 2), mine.works);
  assert.equal(L.newId(r.library), 'w5'); assert.deepEqual(add(r.library, '가을', '셋').works.map((w) => w.id), ['w1', 'w2', 'w3', 'w4', 'w5']);
});
test('병합: 새 번호는 뒤에 나올 백업 번호와도 겹치지 않는다', () => {
  const r = L.importBackup(backup(lib(['가', '1'], ['나', '2'], ['다', '3'])), lib(['봄', '하나']));
  assert.deepEqual(r.library.works.map((w) => w.id), ['w1', 'w4', 'w2', 'w3']); assert.equal(L.newId(r.library), 'w5');
});
test('병합: 같은 제목·본문은 id 가 달라도 건너뛴다', () => {
  const mine = lib(['봄', '하나']);
  for (const theirs of [mine, renumber(mine, 'w2'), renumber(lib([' 봄 ', '하나']), 'w7')]) {
    const r = L.importBackup(backup(theirs), mine);
    assert.deepEqual(counts(r), { mode: 'merge', added: 0, skipped: 1, reissued: 0, replaced: 0 }); assert.deepEqual(r.library.works, mine.works);
  }
});
test('병합: 중복은 최신 본문으로 가리고 이 기기의 이력을 지킨다', () => {
  const mine = lib(['봄', '처음'], ['봄', '끝']);
  const same = L.importBackup(backup(lib(['봄', '끝'])), mine); assert.equal(same.skipped, 1); assert.deepEqual(same.library.works, mine.works);
  assert.equal(L.importBackup(backup(lib(['봄', '처음'])), mine).added, 1);
});
test('병합: 빈 제목은 제목 없음으로 맞춰 본다', () => {
  const b = L.exportBackup(lib(['제목 없음', '글']), NOW); b.works[0].title = '  ';
  assert.equal(L.importBackup(JSON.stringify(b), lib(['', '글'])).skipped, 1);
});
test('병합: 같은 제목·다른 본문은 새 번호와 꼬리표로 둘 다 보존한다 (id 가 겹치든 아니든)', () => {
  const mine = lib(['봄', '하나']);
  for (const [id, expected] of [['w1', 'w2'], ['w5', 'w6']]) {
    const r = L.importBackup(backup(renumber(lib(['봄', '다른 봄']), id)), mine);
    assert.deepEqual(r.library.works.map((w) => [w.id, w.title, L.latestVersion(w).text]), [['w1', '봄', '하나'], [expected, '봄 (복원 2)', '다른 봄']]);
    assert.deepEqual(counts(r), { mode: 'merge', added: 1, skipped: 0, reissued: 1, replaced: 0 });
    const next = add(r.library, '봄 (복원 2)', '고침'); assert.equal(L.workCount(next), 2); assert.equal(next.works[1].versions.length, 2);
  }
});
test('병합: 꼬리표는 이미 있으면 3, 4 로 늘어난다', () => {
  const two = L.importBackup(backup(lib(['봄', '둘'])), lib(['봄', '하나'])).library;
  const three = L.importBackup(backup(lib(['봄', '셋'])), two).library;
  const four = L.importBackup(backup(lib(['봄 (복원 2)', '넷'])), three).library;
  assert.deepEqual(titles(four), ['봄', '봄 (복원 2)', '봄 (복원 3)', '봄 (복원 4)']); assert.equal(new Set(four.works.map((w) => w.id)).size, 4);
});
test('병합: 백업 안에 이미 있는 꼬리표 제목을 가로채지 않는다', () => {
  const r = L.importBackup(backup(lib(['봄', '둘'], ['봄 (복원 2)', '셋'])), lib(['봄', '하나']));
  assert.deepEqual(titles(r.library), ['봄', '봄 (복원 3)', '봄 (복원 2)']);
});
test('병합: 겹치지 않는 id 는 그대로 더한다', () => {
  const r = L.importBackup(backup(renumber(lib(['바다', '파도']), 'w5')), lib(['봄', '하나']));
  assert.deepEqual(r.library.works.map((w) => w.id), ['w1', 'w5']); assert.deepEqual(counts(r), { mode: 'merge', added: 1, skipped: 0, reissued: 0, replaced: 0 });
  assert.ok(r.library.seq >= 5); assert.equal(add(r.library, '가을', '셋').works.at(-1).id, 'w6');
});
test('병합: 이 기기의 seq 가 더 크면 줄이지 않는다', () => {
  const mine = { ...lib(['봄', '하나']), seq: 9 }; const r = L.importBackup(backup(lib(['바다', '파도'])), mine);
  assert.equal(r.library.works[1].id, 'w10'); assert.equal(L.newId(r.library), 'w11');
});
test('병합 왕복: 빈 보관함에 더하면 백업과 같다', () => { const l = add(base(), '봄', '둘'); assert.deepEqual(L.importBackup(backup(l), L.createLibrary(), 'merge').library, l); });
test('병합 왕복: 두 기기의 백업을 합쳐 다시 내보내도 모든 작품이 남는다', () => {
  const a = lib(['봄', '하나'], ['여름', '둘']); const b = lib(['바다', '파도'], ['봄', '다른 봄'], ['여름', '둘']);
  const merged = L.importBackup(backup(b), L.importBackup(backup(a)).library).library;
  const again = L.importBackup(backup(merged)); assert.ok(again.ok); assert.deepEqual(again.library.works, merged.works);
  assert.deepEqual(again.library.works.map((w) => [w.title, L.latestVersion(w).text]), [['봄', '하나'], ['여름', '둘'], ['바다', '파도'], ['봄 (복원 2)', '다른 봄']]);
});

// ───────── v1.1 복원: 전체 덮어쓰기와 공통 ─────────

test('덮어쓰기: 보관함이 백업과 완전히 같아진다', () => {
  const theirs = lib(['바다', '파도']); const r = L.importBackup(backup(theirs), base(), 'overwrite');
  assert.deepEqual(r.library, theirs); assert.deepEqual(counts(r), { mode: 'overwrite', added: 1, skipped: 0, reissued: 0, replaced: 2 });
});
test('덮어쓰기: 다음 새 작품 id 가 복원 작품과 겹치지 않는다', () => {
  const r = L.importBackup(backup(renumber(lib(['바다', '파도']), 'w5')), base(), 'overwrite'); assert.equal(add(r.library, '산', '바위').works.at(-1).id, 'w6');
});
test('빈 백업: 병합은 변화 없음, 덮어쓰기는 빈 보관함', () => {
  const empty = backup(L.createLibrary()); const m = L.importBackup(empty, base()); const o = L.importBackup(empty, base(), 'overwrite');
  assert.deepEqual(m.library, base()); assert.deepEqual(counts(m), { mode: 'merge', added: 0, skipped: 0, reissued: 0, replaced: 0 });
  assert.deepEqual(o.library, L.createLibrary()); assert.deepEqual(counts(o), { mode: 'overwrite', added: 0, skipped: 0, reissued: 0, replaced: 2 });
});
test('mode 는 객체로도 받고, 모르는 값은 병합으로 본다', () => {
  const run = (mode) => L.importBackup(backup(base()), base(), mode).mode;
  assert.equal(run({ mode: 'overwrite' }), 'overwrite'); for (const m of [undefined, null, '', 'x', {}, { mode: 'x' }]) assert.equal(run(m), 'merge');
});
for (const mode of MODES) {
  test(`${mode}: 깨진 백업·다른 앱·다른 버전은 거부하고 보관함을 바꾸지 않는다`, () => {
    const mine = freeze(base()); const FORMAT = '백업 파일 형식이 아닙니다.';
    const cases = [['{', FORMAT], ['null', FORMAT], [backup(base(), { app: 'x' }), FORMAT], [backup(base(), { works: [null] }), FORMAT],
      [backup(base(), { works: [base().works[0], base().works[0]] }), FORMAT], [backup(base(), { schema: 2 }), '지원하지 않는 백업 버전입니다.']];
    for (const [text, error] of cases) assert.deepEqual(L.importBackup(text, mine, mode), { ok: false, error });
    assert.deepEqual(mine, base());
  });
  test(`${mode}: 입력을 바꾸지 않고 결과와 객체를 공유하지 않는다`, () => {
    const mine = freeze(base()); const text = backup(lib(['바다', '파도'], ['여름', '둘'])); const r = L.importBackup(text, mine, mode);
    for (const w of r.library.works) { w.title = '바뀜'; w.versions[0].text = '바뀜'; w.versions.push({}); }
    r.library.works.length = 0;
    assert.deepEqual(mine, base()); assert.equal(L.importBackup(text, mine, mode).library.works.some((w) => w.title === '바뀜'), false);
  });
}
