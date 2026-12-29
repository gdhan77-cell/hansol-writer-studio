import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, MECHANICAL_ENDINGS, CONNECTORS, ABSTRACTIONS } from '../js/core/lexicon.js';

const has = (list, words) => { const set = new Set(list.map((x) => x.term)); for (const w of words) assert.ok(set.has(w), w); };

test('지표 순서와 가중치', () => {
  assert.deepEqual(CATEGORIES.map((c) => [c.id, c.weight]), [['ending', 20], ['connector', 20], ['abstraction', 20], ['rhythm', 15], ['human', 25]]);
});
test('기계적 어미 최소 사전', () => has(MECHANICAL_ENDINGS, ['수 있다', '것이다', '하게 된다', '하는 것이다', '라고 할 수 있다', '라는 뜻이다', '에 불과하다']));
test('연결어 최소 사전', () => has(CONNECTORS, ['그러므로', '따라서', '그럼에도', '결론적으로', '요약하면', '중요한 것은', '뿐만 아니라', '에 있어', '에 있어서', '에 의해', '에 대한', '을 통해', '를 통해', '라는 점에서', '측면에서', '라고 할 수 있다', '하는 것이다', '다시 말해', '즉,', '나아가', '더불어', '과 더불어', '와 함께']));
test('추상어 최소 사전', () => has(ABSTRACTIONS, ['중요성', '필요성', '의미', '가치', '본질', '다양한', '매우', '상당히', '깊이', '진정한', '삶의 지혜', '마음의 여유', '내면의', '성장', '과정', '경험', '치유', '위로', '공감', '소통', '조화', '균형', '에너지', '긍정적', '부정적', '시대적', '현대인', '우리 사회', '삶을 살아가', '의 시간', '라는 것은', '한 편의', '작은 울림', '잔잔한', '따스한']));
test('사전마다 중복 표제어가 없다', () => {
  for (const list of [MECHANICAL_ENDINGS, CONNECTORS, ABSTRACTIONS]) assert.equal(new Set(list.map((x) => x.term)).size, list.length);
});
