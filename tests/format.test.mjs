import test from 'node:test';
import assert from 'node:assert/strict';
import { countChars, sheetLabel, formatDateTime, ymd, safeFilePart } from '../js/core/format.js';

test('공백 포함은 공백과 줄바꿈을 센다', () => assert.equal(countChars('가 나\n다').withSpace, 5));
test('CRLF 는 한 글자로 센다', () => assert.equal(countChars('가\r\n나').withSpace, 3));
test('공백 제외는 스페이스·탭·줄바꿈을 뺀다', () => assert.equal(countChars(' 가\t나\r\n다　').withoutSpace, 3));
test('이모지는 한 글자로 센다', () => assert.equal(countChars('가😀').withSpace, 2));
test('null 도 0자로 처리한다', () => assert.equal(countChars(null).withSpace, 0));
for (const [n, label, ceil] of [[0, '0.00', 0], [1, '0.01', 1], [200, '1.00', 1], [201, '1.01', 2], [1234, '6.17', 7], [2000, '10.00', 10], [2001, '10.01', 11]]) {
  test(`${n}자 → ${label}매, 올림 ${ceil}매`, () => {
    const c = countChars('가'.repeat(n));
    assert.equal(sheetLabel(c.sheets), label);
    assert.equal(c.sheetsCeil, ceil);
  });
}
test('원고지 표시는 모든 글자 수에서 정수 반올림과 같다', () => {
  for (let n = 0; n <= 20000; n += 1) assert.equal(sheetLabel(n / 200), (Math.round(n / 2) / 100).toFixed(2));
});
test('ymd 는 한국 날짜를 쓴다', () => assert.equal(ymd(new Date('2026-12-29T16:05:00Z')), '20261230'));
test('formatDateTime 은 한국 시각이다', () => assert.equal(formatDateTime('2026-12-29T16:05:00Z'), '2026-12-30 01:05'));
test('잘못된 날짜는 빈 문자열', () => { assert.equal(formatDateTime('x'), ''); assert.equal(formatDateTime(null), ''); });
test('파일명 금지 문자를 _ 로 바꾼다', () => assert.equal(safeFilePart('a/b\\c:d*e?f"g<h>i|j'), 'a_b_c_d_e_f_g_h_i_j'));
test('파일명은 40자까지', () => assert.equal([...safeFilePart('가'.repeat(60))].length, 40));
test('빈 제목은 제목없음', () => { assert.equal(safeFilePart('  '), '제목없음'); assert.equal(safeFilePart(undefined), '제목없음'); });
