import test from 'node:test';
import assert from 'node:assert/strict';
import { diffWords, buildDiffHtml, diffStatsLabel, TOKEN_LIMIT } from '../js/core/diff.js';

const n = (ops, type) => ops.filter((o) => o.type === type).length;
const strip = (h) => h.replace(/<[^>]+>/g, '');

test('같은 글은 바뀜 0', () => assert.deepEqual(buildDiffHtml('가 나 다', '가 나 다').stats, { added: 0, removed: 0, changedRatio: 0 }));
test('어절 하나 교체는 추가 1·삭제 1', () => { const o = diffWords('나는 집에 간다', '나는 학교에 간다'); assert.equal(n(o, 'add'), 1); assert.equal(n(o, 'del'), 1); });
test('추가만', () => { const o = diffWords('나는 간다', '나는 천천히 간다'); assert.equal(n(o, 'add'), 1); assert.equal(n(o, 'del'), 0); });
test('삭제만', () => { const o = diffWords('나는 매우 간다', '나는 간다'); assert.equal(n(o, 'add'), 0); assert.equal(n(o, 'del'), 1); });
test('왼쪽은 del, 오른쪽은 ins', () => {
  const r = buildDiffHtml('가 나', '가 다');
  assert.equal(r.leftHtml, '가 <del class="d-del">나</del>');
  assert.equal(r.rightHtml, '가 <ins class="d-add">다</ins>');
});
test('빈 수정본은 전부 삭제', () => { const r = buildDiffHtml('가 나', ''); assert.equal(r.rightHtml, ''); assert.deepEqual(r.stats, { added: 0, removed: 1, changedRatio: 1 }); });
test('둘 다 비어도 예외 없음', () => assert.equal(buildDiffHtml('', '').stats.changedRatio, 0));
test('양쪽 글자는 그대로 보존된다', () => {
  const a = ' 첫 줄이다.\n\n둘째  줄이다.\n끝'; const b = '첫 줄이었다.\n둘째 줄이다.\n\n진짜 끝';
  const r = buildDiffHtml(a, b);
  assert.equal(strip(r.leftHtml), a); assert.equal(strip(r.rightHtml), b);
});
test('비교 결과도 escape 한다', () => assert.doesNotMatch(buildDiffHtml('<b>가</b>', '<i>나</i>').leftHtml, /<b>/));
test('상한을 넘으면 줄 단위로 비교한다', () => {
  const line = '하나 둘 셋 넷 다섯\n'; const a = line.repeat(TOKEN_LIMIT / 4); const b = a + '새로운 끝 줄';
  const r = buildDiffHtml(a, b);
  assert.deepEqual([r.stats.added, r.stats.removed], [1, 0]);
});
test('줄 단위 상한까지 넘어도 멈추지 않는다', () => {
  const make = (c) => Array.from({ length: 5000 }, (_, i) => `${c}${i}`).join('\n');
  assert.equal(buildDiffHtml(make('가'), make('나')).stats.changedRatio, 1);
});
test('통계 문구', () => {
  assert.equal(diffStatsLabel({ added: 3, removed: 2, changedRatio: 0.12 }), '추가 3곳 · 삭제 2곳 · 바뀐 비율 12%');
  assert.match(diffStatsLabel({ added: 1, removed: 0, changedRatio: 0.001 }), /1% 미만/);
});
