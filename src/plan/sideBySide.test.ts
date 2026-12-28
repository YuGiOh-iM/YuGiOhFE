import { expect, test } from 'vitest'
import type { FestivalDetail, FestivalItem, ResultItem, ReviewKeyword } from '../api/client'
import { foodOf, isClear, sharedComplaints } from './sideBySide'

const festival = (status: FestivalItem['status']) =>
  ({ name: '가', status, category: '전체', lift_pct: 0.1, lift_low: -0.1, lift_high: 0.3 }) as FestivalItem
const food = { category: '음식', status: '공개', lift_pct: 0.2, lift_low: 0.1, lift_high: 0.3 } as ResultItem

test('음식 업종의 판정과 수치는 전체 매출과 따로 읽는다', () => {
  const item = foodOf({ festival: festival('효과 불분명'), results: [food] })
  expect(item).toMatchObject({ name: '가', status: '공개', lift_pct: 0.2 })
  expect(isClear(item)).toBe(true)
  expect(isClear(festival('효과 불분명'))).toBe(false)
})

test('음식 결과가 없으면 비우고, 판정하지 않은 축제는 그 까닭을 남긴다', () => {
  expect(foodOf({ festival: festival('공개'), results: [] })).toBeNull()
  expect(foodOf({ festival: festival('장기'), results: [] })?.status).toBe('장기')
})

const heard = (verdict: '엇갈림' | null, ...rows: [string, number][]) =>
  ({
    reviews: {
      verdict,
      keywords: rows.map(([keyword, count]) => ({ keyword, count, sentiment: '아쉬웠던 점' }) as ReviewKeyword),
    },
  }) as Pick<FestivalDetail, 'reviews'>

test('두 축제 이상에 나온 아쉬웠던 점만 모은다', () => {
  const details = [
    heard('엇갈림', ['주차', 5], ['긴 줄', 3], ['비', 2]),
    heard('엇갈림', ['긴 줄', 4], ['주차', 1]),
    heard('엇갈림', ['긴 줄', 2], ['비', 2]),
    heard(null, ['주차', 9]),
    { reviews: null },
  ]
  expect(sharedComplaints(details)).toEqual([
    { keyword: '긴 줄', festivals: 3 },
    { keyword: '비', festivals: 2 },
  ])
})
