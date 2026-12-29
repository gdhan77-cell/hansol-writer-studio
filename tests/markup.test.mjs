import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRedHtml, buildMonoHtml, splitParagraphs, escapeHtml } from '../js/core/markup.js';
import { diagnose } from '../js/core/diagnose.js';
import { SAMPLES } from '../js/data/samples.js';

const count = (s, re) => (s.match(re) ?? []).length;
const plain = (html) => html.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '');

test('표시 구간을 mark.hl 로 감싼다', () => {
  assert.equal(buildRedHtml('가나다', [{ start: 1, end: 2, cat: 'ending', note: '메모' }]), '<p>가<mark class="hl hl-ending" data-cat="ending" title="메모">나</mark>다</p>');
});
test('스크립트 입력은 글자로 바뀐다', () => {
  const html = buildRedHtml('<script>alert(1)</script>', [{ start: 0, end: 8, cat: 'ending', note: '" onclick="x' }]);
  assert.doesNotMatch(html, /<script|" onclick/);
});
test('escapeHtml 은 다섯 글자를 바꾼다', () => assert.equal(escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;'));
test('흑백본에는 표시와 적색이 없다', () => { for (const s of SAMPLES) assert.doesNotMatch(buildMonoHtml(s.text), /mark|#C62828/i); });
test('문단 수가 진단과 같다', () => {
  for (const s of SAMPLES) {
    const r = diagnose(s.text);
    assert.equal(count(buildRedHtml(s.text, r.highlights), /<p>/g), r.counts.paragraphs);
    assert.equal(count(buildMonoHtml(s.text), /<p>/g), r.counts.paragraphs);
  }
});
test('표시 수가 highlights 수와 같다', () => { for (const s of SAMPLES) { const r = diagnose(s.text); assert.equal(count(buildRedHtml(s.text, r.highlights), /<mark /g), r.highlights.length); } });
test('표시해도 원문 글자는 그대로다', () => { for (const s of SAMPLES) assert.equal(plain(buildRedHtml(s.text, diagnose(s.text).highlights)), plain(buildMonoHtml(s.text))); });
test('문단 오프셋 유지 (CRLF 포함)', () => {
  const t = '\n\n  가나\r\n다\r\n \r\n라마  \n\n\n바';
  const ps = splitParagraphs(t);
  assert.deepEqual(ps.map((p) => p.text), ['가나\r\n다', '라마', '바']);
  for (const p of ps) assert.equal(t.slice(p.start, p.start + p.text.length), p.text);
});
test('문단 안 줄바꿈은 br 로 남긴다', () => assert.equal(buildMonoHtml('가\n나'), '<p>가<br>나</p>'));
test('문단에 걸친 표시는 문단마다 나눈다', () => assert.equal(count(buildRedHtml('가나\n\n다라', [{ start: 1, end: 5, cat: 'ending', note: '' }]), /<mark /g), 2));
test('빈 글은 빈 문자열', () => { assert.equal(buildRedHtml('', []), ''); assert.equal(buildMonoHtml('  '), ''); });
