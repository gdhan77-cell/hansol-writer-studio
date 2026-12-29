// 진단 사전 (순수 데이터). term 의 공백은 원고의 공백 1칸 이상과 일치한다.
// lead: true  → 낱말 첫머리에서만 일치 (앞에 한글이 붙으면 제외)
// after / notBefore → 정규식 조각으로 쓰는 문맥 조건

export const CATEGORIES = [
  { id: 'ending', label: '반복 어미', weight: 20, desc: '같은 종결 어미와 기계적 서술이 되풀이되는 정도' },
  { id: 'connector', label: '번역투·기계적 연결어', weight: 20, desc: '논리 연결어와 번역투 구문이 문장마다 끼어드는 정도' },
  { id: 'abstraction', label: '추상 명사·상투적 수식', weight: 20, desc: '손에 잡히지 않는 낱말과 과한 수식의 밀도' },
  { id: 'rhythm', label: '문장 리듬', weight: 15, desc: '문장 길이가 고르게 되풀이되어 단조로운 정도' },
  { id: 'human', label: '인간의 결', weight: 25, desc: '점수가 높을수록 감각·사물·사람의 목소리가 적음' },
];

export const MECHANICAL_ENDINGS = [
  { term: '라고 할 수 있다' }, { term: '라고 할 수 있습니다' },
  { term: '수 있다', lead: true }, { term: '수 있습니다', lead: true }, { term: '수 있을 것이다', lead: true },
  { term: '하는 것이다' }, { term: '것이다', lead: true }, { term: '것입니다', lead: true },
  { term: '하게 된다' }, { term: '하게 됩니다' },
  { term: '라는 뜻이다' }, { term: '에 불과하다' },
];

export const CONNECTORS = [
  { term: '그러므로', lead: true }, { term: '따라서', lead: true, notBefore: '[를을]\\s' },
  { term: '그럼에도 불구하고', lead: true }, { term: '그럼에도', lead: true },
  { term: '결론적으로', lead: true }, { term: '요약하면', lead: true },
  { term: '중요한 것은', lead: true }, { term: '뿐만 아니라' },
  { term: '에 있어서', kind: 'translation', after: '(?=[\\s,]|$)' },
  { term: '에 있어', kind: 'translation', after: '(?=[\\s,]|$)' },
  { term: '에 의해', kind: 'translation' }, { term: '에 대한', kind: 'translation' },
  { term: '을 통해', kind: 'translation' }, { term: '를 통해', kind: 'translation' },
  { term: '라는 점에서' }, { term: '측면에서' },
  { term: '라고 할 수 있다' }, { term: '하는 것이다' },
  { term: '다시 말해', lead: true }, { term: '즉,', lead: true }, { term: '나아가', lead: true, after: '(?=[\\s,]|$)' },
  { term: '과 더불어' }, { term: '와 더불어' }, { term: '더불어', lead: true },
  { term: '와 함께', weight: 0.5 }, { term: '과 함께', weight: 0.5 },
];

export const ABSTRACTIONS = [
  '중요성', '필요성', '의미', '가치', '본질', '다양한', '다양하게', '진정한', '삶의 지혜', '마음의 여유', '내면의',
  '성장', '과정', '경험', '치유', '공감', '소통', '조화', '균형', '에너지', '긍정적', '부정적', '시대적', '현대인',
  '우리 사회', '삶을 살아가', '한 편의', '작은 울림', '잔잔한', '따스한',
].map((term) => ({ term, lead: true })).concat([
  // '지붕 위로'의 방향 '위로'는 빼고, 위안을 뜻하는 쓰임만 잡는다.
  { term: '위로', lead: true, after: '(?=[를가와의]|받|하|해|이\\s?되)' },
  { term: '매우', lead: true, kind: 'intensifier' }, { term: '상당히', lead: true, kind: 'intensifier' },
  { term: '깊이', lead: true, kind: 'intensifier' },
  { term: '의 시간', after: '(?![가-힣]*표)' }, { term: '라는 것은' },
]);

// 인간의 결: 낱말 경계와 조사를 함께 보아 '그러나'의 '그', '사용'의 '용' 같은 오탐을 막는다.
export const PERSON_PATTERN =
  '(?:나|너|저|우리|당신|그녀|그)(?:는|를|의|에게|도|와|만|한테)|(?:내|네|제)(?:가|게)?|(?:그|당신|그녀|우리)가|난|넌|우리(?!\\s사회)';

export const SENSE_STEMS = [
  '보았', '보였', '보이', '바라보', '바라봤', '봤다', '봤는데', '듣', '들었', '들렸', '들리', '들려', '냄새', '향기', '향이', '향을',
  '맛', '차갑', '차가', '따뜻', '뜨겁', '뜨거', '미지근', '만지', '만졌', '촉감', '부드럽', '부드러', '거칠', '거친',
  '아프', '아팠', '웃음', '웃었', '웃는', '울었', '울음', '울먹', '숨(?!기|겨|긴)', '소리', '목소리', '젖은', '젖었', '시린', '시렸', '눅눅', '끈적', '달그락', '바스락',
];

export const CONCRETE_NOUNS = [
  '아침', '저녁', '밤', '새벽', '오후', '오전', '정오', '의자', '책상', '창', '창문', '창가', '창틀', '문', '문틈', '문고리', '컵', '찻잔', '주전자', '밥', '국', '김치',
  '신발', '구두', '양말', '우산', '버스', '전화', '책', '연필', '봉투', '편지', '우표', '손', '손등', '손바닥', '손가락', '발', '무릎', '어깨', '눈', '비', '바람', '햇빛', '햇살',
  '골목', '부엌', '마당', '계단', '시장', '가방', '주머니', '장갑', '외투', '난로', '접시', '숟가락', '커피', '귤', '사과', '빵', '고양이', '개', '나무', '단추', '수건', '비누', '어머니', '아버지', '할머니', '할아버지',
];

export const NUMBER_PATTERN =
  '\\d+|(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\\s?(?:시|개|잔|명|번|장|권|마리|층|살|그릇|켤레|통)(?![가-힣]{2})';
