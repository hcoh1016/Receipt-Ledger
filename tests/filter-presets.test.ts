import test from 'node:test';
import assert from 'node:assert/strict';
import { periodRange } from '../src/utils/filterPresets';
test('지난달은 연도 경계를 넘어가고 윤년 2월 말일을 포함한다', () => {
  assert.deepEqual(periodRange('지난달','2026-01-15'), {startDate:'2025-12-01',endDate:'2025-12-31'});
  assert.deepEqual(periodRange('지난달','2024-03-15'), {startDate:'2024-02-01',endDate:'2024-02-29'});
});
test('이번 달 전체 및 최근 3개월은 두 달 전 1일부터 오늘까지', () => {
  assert.deepEqual(periodRange('이번 달','2026-02-03'), {startDate:'2026-02-01',endDate:'2026-02-28'});
  assert.deepEqual(periodRange('최근 3개월','2026-01-15'), {startDate:'2025-11-01',endDate:'2026-01-15'});
});
