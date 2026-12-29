import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/core/library.js';
import { NOW } from './helpers.mjs';

const add = (lib, title, text, extra = {}) => L.upsertWork(lib, { title, genre: '에세이', text, score: 40, grade: '주의', ...extra }, NOW);
const base = () => add(add(L.createLibrary(), '봄', '하나'), '여름', '둘');
const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };
const backup = (lib, patch = {}) => JSON.stringify({ ...L.exportBackup(lib, NOW), ...patch });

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
test('같은 id 는 가져온 쪽으로 대체, 나머지는 유지', () => {
  const mine = add(L.createLibrary(), '내 글', '내용'); const r = L.importBackup(backup(base()), mine);
  assert.deepEqual(r.library.works.map((w) => w.title), ['봄', '여름']); assert.deepEqual([r.added, r.replaced], [1, 1]);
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
