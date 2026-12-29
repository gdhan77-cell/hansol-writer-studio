import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLES } from '../js/data/samples.js';
import { diagnose } from '../js/core/diagnose.js';
import { FORBIDDEN } from './helpers.mjs';

test('예시는 2종', () => assert.deepEqual(SAMPLES.map((s) => s.id), ['story', 'essay']));
for (const s of SAMPLES) {
  test(`${s.id}: 필드와 (예시) 표기`, () => { assert.ok(s.title.startsWith('(예시)') && s.label.startsWith('(예시)') && s.genre && s.text); });
  test(`${s.id}: 500~900자, 3~6문단`, () => {
    const c = diagnose(s.text).counts;
    assert.ok(c.withSpace >= 500 && c.withSpace <= 900, String(c.withSpace));
    assert.ok(c.paragraphs >= 3 && c.paragraphs <= 6);
  });
  test(`${s.id}: 금지어 없음`, () => assert.doesNotMatch(JSON.stringify(s), FORBIDDEN));
}
test('단편 예시는 55점 이상', () => assert.ok(diagnose(SAMPLES[0].text).score >= 55));
test('에세이 예시는 30~74점', () => { const n = diagnose(SAMPLES[1].text).score; assert.ok(n >= 30 && n <= 74); });
test('두 예시 모두 적색 표시가 있다', () => { for (const s of SAMPLES) assert.ok(diagnose(s.text).highlights.length >= 5); });
