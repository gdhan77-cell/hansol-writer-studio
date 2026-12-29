import test from 'node:test';
import assert from 'node:assert/strict';
import { loadState, saveState } from '../js/core/storage.js';
import { fakeStorage } from './helpers.mjs';

test('저장하고 읽는다', () => { const storage = fakeStorage(); assert.deepEqual(saveState('k', { a: 1 }, { storage }), { ok: true }); assert.deepEqual(loadState('k', null, { storage }), { a: 1 }); });
test('없는 키는 fallback', () => assert.equal(loadState('k', 7, { storage: fakeStorage() }), 7));
test('깨진 JSON 은 .broken 에 원문 보관', () => { const storage = fakeStorage({ k: '{깨짐' }); assert.equal(loadState('k', 7, { storage }), 7); assert.equal(storage.map.get('k.broken'), '{깨짐'); });
test('형식이 틀린 저장본도 보관한다', () => { const storage = fakeStorage({ k: '{"a":1}' }); assert.equal(loadState('k', 7, { storage, validate: () => null }), 7); assert.equal(storage.map.get('k.broken'), '{"a":1}'); });
test('validate 결과를 돌려준다', () => assert.equal(loadState('k', 0, { storage: fakeStorage({ k: '2' }), validate: (v) => v * 2 }), 4));
test('용량 예외는 ok:false', () => assert.equal(saveState('k', 1, { storage: fakeStorage({}, { failSet: true }) }).ok, false));
test('읽기 차단에도 예외가 없다', () => assert.equal(loadState('k', 7, { storage: fakeStorage({}, { failGet: true }) }), 7));
test('깨진 저장본 보관마저 실패해도 예외가 없다', () => assert.equal(loadState('k', 7, { storage: fakeStorage({ k: '{' }, { failSet: true }) }), 7));
test('저장소가 없는 환경', () => { assert.equal(loadState('k', 7), 7); assert.equal(saveState('k', 1).ok, false); });
