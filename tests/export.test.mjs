import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRedDocumentFile, buildSummaryMarkdown, redFileName, summaryFileName, backupFileName, DISCLAIMER } from '../js/core/export.js';
import { diagnose } from '../js/core/diagnose.js';
import { AI_TEXT, HUMAN_TEXT } from './helpers.mjs';

const result = diagnose(AI_TEXT);
const input = { title: '봄 <밤>', genre: '에세이', dateLabel: '2026-12-30 01:05', text: AI_TEXT, result };
const html = buildRedDocumentFile(input);
const md = buildSummaryMarkdown(input);

test('적색 문서: 적색·제목·점수·noindex', () => {
  assert.match(html, /#C62828/); assert.match(html, /봄 &lt;밤&gt;/); assert.match(html, /noindex, nofollow/);
  assert.ok(html.includes(`AI 티 ${result.score}점 · ${result.grade.label}`));
});
test('적색 문서: 지표 5개', () => assert.equal(html.match(/<tr data-metric=/g).length, 5));
test('적색 문서: 표시·제안·매수', () => { assert.match(html, /<mark class="hl/); assert.ok(html.includes(result.suggestions[0].title)); assert.match(html, /\d+\.\d\d매 \(올림 \d+매\)/); });
test('적색 문서: 외부 링크와 스크립트 0', () => { assert.doesNotMatch(html, /https?:|<script|<link|@import|url\(/); });
test('적색 문서: 원고 속 스크립트도 글자로 남는다', () => {
  const text = '<script>매우</script> 의미.';
  assert.doesNotMatch(buildRedDocumentFile({ ...input, title: '<script>', text, result: diagnose(text) }), /<script/);
});
test('요약: 글자 수·매수·점수·등급·제안', () => {
  assert.ok(md.includes(`공백 포함 ${result.counts.withSpace}자 / 공백 제외 ${result.counts.withoutSpace}자`));
  assert.match(md, /200자 원고지: \d+\.\d\d매 \(올림 \d+매\)/);
  assert.ok(md.includes(`${result.score}점 (${result.grade.label})`)); assert.ok(md.includes(result.suggestions[0].title));
});
test('요약: 지표 표 5줄', () => { for (const m of result.metrics) assert.ok(md.includes(`| ${m.label} | ${m.score} |`)); });
test('요약: 마지막 줄은 참고용 안내', () => assert.equal(md.split('\n').at(-1), DISCLAIMER));
test('요약: 신호 없는 글 안내', () => assert.match(buildSummaryMarkdown({ ...input, result: diagnose('비가 온다. 나는 문을 닫고 국을 데웠다. 춥니?') }), /신호가 적은 원고/));
test('사람 글도 내보낼 수 있다', () => assert.match(buildRedDocumentFile({ ...input, text: HUMAN_TEXT, result: diagnose(HUMAN_TEXT) }), /자연스러움/));
test('파일명 규칙', () => {
  assert.equal(redFileName('봄/밤', '20261230'), '한솔작가_적색퇴고_봄_밤_20261230.html');
  assert.equal(summaryFileName('', '20261230'), '한솔작가_진단요약_제목없음_20261230.md');
  assert.equal(backupFileName('20261230'), 'hansol-writer-backup-20261230.json');
});
