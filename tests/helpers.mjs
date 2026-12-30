import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
export const exists = (p) => fs.existsSync(path.join(ROOT, p));
export function walk(dir = '.') {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    if (e.name === '.git') return []; // 저장소 안에서 시험할 때 커밋 기록·작성자 주소를 앱 파일로 세지 않는다
    const p = path.posix.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

// 검출용 정규식 — 이 낱말들은 테스트 파일에만 존재해야 한다.
export const FORBIDDEN = /신춘문예|광남일보|응모|당선|소감|심사 결과|첫 탕|직영|공포의 방향|성산대교|시흥대로|렉스빌|08652|8710|@gmail|@naver|@hanmail|gdhan7@|gdhan77@|3333|계좌|입금|주민등록|생년월일|sk-|AIza|ghp_|xoxb-|gsk_|패스워드|비밀번호:/;
export const FALSE_CLAIMS = /국가공인|최고의|유일한|최초의|\d+\s*년\s*경력|수강생\s*\d+/;

export const AI_TEXT = '그러므로 독서의 중요성은 매우 크다고 할 수 있다. 결론적으로 다양한 경험을 통해 성장할 수 있다. 중요한 것은 진정한 소통의 가치를 이해하는 것이다. 뿐만 아니라 공감에 대한 본질을 깊이 배울 수 있다. 따라서 현대인의 삶에 있어 균형은 필요한 것이다. 나아가 긍정적 에너지를 통해 치유될 수 있다.';
export const HUMAN_TEXT = '비가 왔다. 나는 우산을 두고 나온 걸 버스에서 알았다. "또 젖겠네." 옆자리 할머니가 웃으며 비닐봉지를 하나 내밀었다. 봉지에서는 멸치 냄새가 났고, 손잡이가 끊어질 듯 얇았고, 그래도 나는 그걸 머리에 썼다. 고맙다는 말은 못 했다. 신발이 먼저 젖었다. 집까지 420걸음. 문고리가 차가웠다.';
export const NOW = '2026-12-29T16:05:00.000Z';

export function fakeStorage(initial = {}, { failSet = false, failGet = false } = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem(k) { if (failGet) throw new Error('blocked'); return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { if (failSet) throw new Error('QuotaExceededError'); map.set(k, String(v)); },
  };
}
