import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, splitSentences, gradeOf, resolveHighlights, collectEvidence, countParagraphs } from '../js/core/diagnose.js';
import { CONNECTORS, ABSTRACTIONS, MECHANICAL_ENDINGS } from '../js/core/lexicon.js';
import { SAMPLES } from '../js/data/samples.js';
import { AI_TEXT, HUMAN_TEXT, read } from './helpers.mjs';

const metric = (text, id) => diagnose(text).metrics.find((m) => m.id === id);
const CORPUS = { ai: AI_TEXT, human: HUMAN_TEXT, story: SAMPLES[0].text, essay: SAMPLES[1].text, crlf: AI_TEXT.replace(/\. /g, '.\r\n\r\n'), one: '안녕', emoji: '😀 매우 좋다. 😀 의미가 있다.' };

for (const [name, value] of [['빈 문자열', ''], ['공백만', ' \n\t \r\n'], ['undefined', undefined], ['문장 부호만', '... !? …']]) {
  test(`${name}은 0점이고 예외가 없다`, () => {
    const r = diagnose(value);
    assert.equal(r.score, 0);
    assert.equal(r.grade.code, 'human');
    assert.equal(r.metrics.length, 5);
    assert.ok(r.metrics.every((m) => m.score === 0));
    assert.deepEqual(r.highlights, []);
  });
}
test('같은 입력은 언제나 같은 결과', () => { for (const t of Object.values(CORPUS)) assert.deepEqual(diagnose(t), diagnose(t)); });
test('AI 티가 진한 글은 55점 이상', () => assert.ok(diagnose(AI_TEXT).score >= 55));
test('사람의 결이 있는 글은 30점 미만', () => assert.ok(diagnose(HUMAN_TEXT).score < 30));
test('두 글의 점수 차는 25점 이상', () => assert.ok(diagnose(AI_TEXT).score - diagnose(HUMAN_TEXT).score >= 25));

for (const [name, text] of Object.entries(CORPUS)) {
  test(`[${name}] 지표 구조와 가중 합계`, () => {
    const r = diagnose(text);
    assert.deepEqual(r.metrics.map((m) => m.id), ['ending', 'connector', 'abstraction', 'rhythm', 'human']);
    assert.equal(r.metrics.reduce((a, m) => a + m.weight, 0), 100);
    for (const m of r.metrics) assert.ok(Number.isInteger(m.score) && m.score >= 0 && m.score <= 100);
    assert.equal(r.score, Math.round(r.metrics.reduce((a, m) => a + m.score * m.weight, 0) / 100));
    assert.deepEqual(r.grade, gradeOf(r.score));
  });
  test(`[${name}] 표시 구간은 유효하고 겹치지 않는다`, () => {
    let last = 0;
    for (const h of diagnose(text).highlights) {
      assert.ok(h.start >= last && h.end > h.start && h.end <= text.length);
      assert.ok(text.slice(h.start, h.end).trim());
      assert.ok(['ending', 'connector', 'abstraction'].includes(h.cat) && h.note);
      last = h.end;
    }
  });
  test(`[${name}] 근거의 match 는 원문 구간과 같다`, () => {
    for (const m of diagnose(text).metrics) for (const f of m.findings) assert.equal(f.match, text.slice(f.start, f.end));
  });
}
for (const [score, code, label] of [[0, 'human', '자연스러움'], [29, 'human', '자연스러움'], [30, 'caution', '주의'], [54, 'caution', '주의'], [55, 'high', 'AI 티 높음'], [74, 'high', 'AI 티 높음'], [75, 'veryhigh', '매우 높음'], [100, 'veryhigh', '매우 높음']]) {
  test(`등급 경계 ${score} → ${label}`, () => assert.deepEqual(gradeOf(score), { code, label }));
}

test('ending: ~수 있다 탐지', () => assert.ok(metric('우리는 배울 수 있다.', 'ending').findings.some((f) => f.match === '수 있다')));
test('ending: ~것이다 탐지', () => assert.ok(metric('그것은 옳은 것이다.', 'ending').findings.some((f) => f.match === '것이다')));
test('ending: 했다 3연속 탐지', () => {
  const m = metric('책을 정리했다. 방을 청소했다. 길을 산책했다.', 'ending');
  assert.equal(m.findings.length, 3);
  assert.equal(m.count, 1);
});
test('ending: 같은 어미 2연속은 연속으로 보지 않는다', () => assert.equal(metric('책을 정리했다. 방을 청소했다. 비가 온다.', 'ending').findings.length, 0));
test('ending: 의문·대화가 섞이면 점수가 낮아진다', () => {
  assert.ok(metric('비가 온다. 갈까? "가자." 문을 연다. 춥네!', 'ending').score < metric('비가 온다. 문을 연다. 길을 걷는다. 집에 닿았다. 불을 켠다.', 'ending').score);
});
test('사전 어미를 모두 탐지한다', () => { for (const { term } of MECHANICAL_ENDINGS) assert.ok(metric(`이것은 말${term}.`.replace(/말(수|것)/, '말 $1'), 'ending').count >= 1, term); });
test('사전 연결어를 모두 탐지한다', () => { for (const { term, lead } of CONNECTORS) assert.ok(metric(`${lead ? '' : '바람'}${term} 간다.`, 'connector').count >= 1, term); });
test('사전 추상어를 모두 탐지한다', () => { for (const { term, lead } of ABSTRACTIONS) assert.ok(metric(`${lead ? '' : '바람'}${term}${term === '위로' ? '를' : ''} 있다.`, 'abstraction').count >= 1, term); });
test('방향을 뜻하는 위로는 추상어가 아니다', () => assert.equal(metric('연이 지붕 위로 날았다.', 'abstraction').count, 0));
test('"그를 따라서"는 연결어가 아니다', () => assert.equal(metric('강을 따라서 걸었다.', 'connector').count, 0));
test('연결어 없는 짧은 글은 connector 0점', () => assert.equal(metric('비가 온다. 춥다. 문을 닫는다.', 'connector').score, 0));
test('human: 감각과 사물이 많으면 점수가 낮아진다', () => assert.ok(metric(HUMAN_TEXT, 'human').score + 40 < metric(AI_TEXT, 'human').score));
test('human: 그러나·나라 같은 낱말을 인칭으로 세지 않는다', () => assert.match(metric('그러나 나라는 제도를 고쳤다.', 'human').summary, /^인칭 0 /));
test('human 근거는 적색 표시에 들어가지 않는다', () => assert.ok(diagnose(HUMAN_TEXT).highlights.every((h) => h.cat !== 'human')));
test('human: 상투어가 섞인 문장은 좋은 결로 꼽지 않는다', () => {
  const m = metric('나는 창문을 닫고 국을 데웠다. 그러므로 나는 책의 매우 큰 가치를 보았다.', 'human');
  assert.deepEqual(m.findings.map((f) => f.start), [0]);
});
test('rhythm: 3문장 미만은 0점', () => assert.equal(metric('비가 온다. 문을 닫는다.', 'rhythm').score, 0));
test('rhythm: 같은 길이 반복은 높은 점수', () => assert.ok(metric('가나다라마. 바사아자차. 카타파하가. 나다라마바.', 'rhythm').score >= 90));
test('rhythm: 길이가 크게 다르면 낮은 점수', () => assert.ok(metric('비. 나는 오래도록 창가에 서서 젖은 골목을 내려다보았다. 춥다. 우산은 버스에 두고 왔고 돈은 없었다.', 'rhythm').score <= 20));

test('문장 분리: 부호와 줄바꿈', () => assert.deepEqual(splitSentences('간다. 올까?\n끝…').map((s) => s.text), ['간다.', '올까?', '끝…']));
test('문장 분리: 소수점에서 끊지 않는다', () => assert.equal(splitSentences('키는 3.5배다.').length, 1));
test('문장 분리: 마침표 없는 시행', () => assert.equal(splitSentences('바람이 분다\n생각한다').length, 2));
test('문장 분리: 오프셋 유지', () => { for (const t of Object.values(CORPUS)) for (const s of splitSentences(t)) assert.equal(t.slice(s.start, s.end), s.text); });
test('문단은 빈 줄로 센다', () => { assert.equal(countParagraphs('가\n나\n\n다\r\n \r\n라'), 3); assert.equal(countParagraphs(''), 0); });
test('겹치는 표시는 긴 쪽을 남긴다', () => {
  assert.deepEqual(resolveHighlights([{ start: 0, end: 3 }, { start: 1, end: 6 }, { start: 6, end: 7 }], 10).map((h) => [h.start, h.end]), [[1, 6], [6, 7]]);
});
test('제안은 3~6개이고 점수순이다', () => {
  for (const t of Object.values(CORPUS)) {
    const r = diagnose(t);
    assert.ok(r.suggestions.length >= 3 && r.suggestions.length <= 6);
    const scores = r.suggestions.filter((s) => s.cat !== 'general').map((s) => r.metrics.find((m) => m.id === s.cat).score);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
  }
});
test('신호가 없으면 근거 목록이 비어 있다', () => assert.deepEqual(collectEvidence(diagnose('비가 온다. 나는 문을 닫고 국을 데웠다. 춥니?')), []));
test('50,000자 진단은 1초 안', () => {
  for (const seed of [AI_TEXT, HUMAN_TEXT, '가', '수 있', ' ', '"', '.']) {
    const big = seed.repeat(Math.ceil(50000 / seed.length));
    const t = performance.now(); diagnose(big);
    assert.ok(performance.now() - t < 1000, seed.slice(0, 5));
  }
});
test('core 모듈은 화면 객체를 직접 참조하지 않는다', () => {
  for (const f of ['diagnose', 'lexicon', 'markup', 'diff', 'library', 'export', 'format']) assert.doesNotMatch(read(`js/core/${f}.js`), /\b(document|window|localStorage)\b/);
  assert.doesNotMatch(read('js/core/storage.js'), /\b(document|window)\b/);
});
