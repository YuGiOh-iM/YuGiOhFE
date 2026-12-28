import { expect, test } from 'vitest'
import type { FestivalItem } from '../api/client'
import { budgetOpinionKey, festivalRows, summarize } from './compare'

const item = (name: string, year: number, budget: number | null, more: Partial<FestivalItem> = {}) =>
  ({
    name,
    city: '수원',
    year,
    start: `${year}-10-01`,
    budget_mwon: budget,
    status: null,
    lift_pct: null,
    lift_low: null,
    lift_high: null,
    ...more,
  }) as FestivalItem
const lift = (status: FestivalItem['status'], value: number) => ({
  status,
  lift_pct: value,
  lift_low: value - 0.1,
  lift_high: value + 0.1,
})

test('기존 전체 매출 의견을 이어 쓰고 음식 업종 의견은 따로 보관한다', () => {
  expect(budgetOpinionKey('수원', 'latest', '')).toBe('비교표-수원')
  expect(budgetOpinionKey('수원', 2024, '')).toBe('비교표-수원-2024')
  expect(budgetOpinionKey('수원', 2024, '음식')).toBe('비교표-수원-2024-음식')
})

test('같은 축제를 묶고 최근 결산이 큰 순서로 놓는다', () => {
  const rows = festivalRows([
    item('가', 2024, 500),
    item('나', 2025, 900),
    item('다', 2025, null),
    item('가', 2023, 300),
  ])
  expect(rows.map((row) => row.name)).toEqual(['나', '가', '다'])
  expect(rows[1]!.years.map((year) => year.year)).toEqual([2023, 2024])
})

test('결산을 공시한 바로 앞 해와 비교하고, 비교할 해가 없으면 비운다', () => {
  const rows = festivalRows([
    item('가', 2022, 300),
    item('가', 2023, null),
    item('가', 2024, 250),
    item('나', 2024, 100),
    item('다', 2023, 50),
    item('다', 2024, null),
  ])
  expect(rows.map((row) => row.change)).toEqual([{ year: 2022, mwon: -50 }, null, null])
})

test('가장 최근 해만 세고, 공시가 없는 축제는 합계에서 뺀다', () => {
  const rows = festivalRows([
    item('가', 2024, 500, lift('공개', 0.2)),
    item('가', 2023, 400, lift('공개', -0.2)),
    item('나', 2024, null, lift('효과 불분명', 0.1)),
    item('다', 2024, 200, lift('공개', -0.1)),
    item('라', 2024, 100, { status: '장기' }),
  ])
  expect(summarize(rows)).toEqual({ count: 4, total: 800, unknown: 1, up: 1, down: 1, unclear: 1, unjudged: 1 })
  expect(summarize([]).total).toBeNull()
})

test('연도 선택과 모든 해 요약은 해당 축제를 세고 이전 결산을 유지한다', () => {
  const items = [
    item('가', 2025, 900, lift('효과 불분명', 0.1)),
    item('가', 2024, 500, lift('공개', 0.2)),
    item('가', 2023, 300),
    item('나', 2024, null, { status: '장기' }),
  ]
  const selected = festivalRows(items, 2024)
  expect(selected.map(({ item: entry }) => entry.year)).toEqual([2024, 2024])
  expect(selected[0]?.change).toEqual({ year: 2023, mwon: 200 })
  expect(summarize(selected)).toMatchObject({ count: 2, up: 1, total: 500 })
  expect(summarize(festivalRows(items, 'all'))).toMatchObject({ count: 4, up: 1, total: 1700 })
  expect(summarize(festivalRows(items))).toMatchObject({ count: 2, up: 0, total: 900 })
})
