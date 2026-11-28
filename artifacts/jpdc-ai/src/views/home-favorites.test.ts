import assert from 'node:assert/strict';
import test from 'node:test';
import { getFavoriteAssistantItems } from './HomeView';

test('즐겨찾기가 없으면 빈 비서 목록을 반환한다', () => {
  assert.deepEqual(getFavoriteAssistantItems([]), []);
});

test('홈 화면 비서와 이름이 다른 즐겨찾기도 표시 이름을 보존한다', () => {
  const [favorite] = getFavoriteAssistantItems(['번역 비서']);

  assert.equal(favorite.label, '번역 비서');
  assert.equal(favorite.desc, '다국어 고품질 번역, 자연스러운 문장');
});

test('홈 화면 카드에 없는 즐겨찾기도 시작 가능한 카드로 표시한다', () => {
  const [favorite] = getFavoriteAssistantItems(['법률 자문 비서']);

  assert.equal(favorite.label, '법률 자문 비서');
  assert.equal(favorite.desc, '비서마켓에서 즐겨찾기에 추가한 비서입니다.');
  assert.deepEqual(favorite.starters, []);
});
