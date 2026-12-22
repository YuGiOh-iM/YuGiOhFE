import { expect, test } from 'vitest'
import type { FestivalItem } from '../api/client'
import { groupFestivals, matches, sameFestival } from './search'

const item = (city: string, name: string, year: number, status: FestivalItem['status'] = null) =>
  ({ event_id: `${city}-${name}-${year}`, city, name, year, start: `${year}-09-26`, status }) as FestivalItem

test('띄어쓰기와 시 이름으로 찾는다', () => {
  const festival = item('시흥', '시흥갯골축제', 2025)
  expect(matches(festival, '', '갯골 축제')).toBe(true)
  expect(matches(festival, '', '시흥시')).toBe(true)
  expect(matches(festival, '수원', '')).toBe(false)
})

test('같은 축제는 한 줄로 묶고 최근 해를 대표로 쓴다', () => {
  const items = [item('수원', '연극축제', 2025), item('수원', '연극축제', 2023), item('안양', '춤축제', 2024, '공개')]
  const groups = groupFestivals(items)
  expect(groups.map((group) => group.name)).toEqual(['춤축제', '연극축제'])
  expect(groups[1]).toMatchObject({ years: [2023, 2025], latest: { year: 2025 } })
  expect(sameFestival(items, items[0]!).map((other) => other.year)).toEqual([2023, 2025])
})

test('이름이 같아도 시가 다르면 다른 축제다', () => {
  expect(groupFestivals([item('수원', '벚꽃축제', 2025), item('안양', '벚꽃축제', 2025)])).toHaveLength(2)
})
