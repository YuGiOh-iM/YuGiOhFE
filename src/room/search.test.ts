import { expect, test } from 'vitest'
import type { FestivalItem } from '../api/client'
import { groupFestivals, held, matches, sameFestival } from './search'

const item = (city: string, name: string, year: number, status: FestivalItem['status'] = null) =>
  ({ event_id: `${city}-${name}-${year}`, city, name, year, start: `${year}-09-26`, status }) as FestivalItem

test('띄어쓰기와 시 이름으로 찾는다', () => {
  const festival = item('시흥', '시흥갯골축제', 2025)
  expect(matches(festival, '', '갯골 축제')).toBe(true)
  expect(matches(festival, '', '시흥시')).toBe(true)
  expect(matches(festival, '수원', '')).toBe(false)
})

test('초성으로 찾고, 글자와 섞어 써도 찾는다', () => {
  const festival = item('수원', '수원화성문화제', 2025)
  for (const query of ['ㅅㅇㅎㅅ', 'ㅎㅅ ㅁㅎㅈ', '수원ㅎㅅ', 'ㅅㅇ화성']) expect(matches(festival, '', query)).toBe(true)
  for (const query of ['ㅎㅅㄱ', '수원ㅂ', 'ㅈㅅ', 'ㅏ']) expect(matches(festival, '', query)).toBe(false)
  expect(matches(festival, '안양', 'ㅅㅇ')).toBe(false)
})

test('자판에서 합쳐진 자음은 초성 둘로 나눠 찾는다', () => {
  const festival = item('용인', '봄 가을 산책', 2025)
  expect(matches(festival, '', 'ㅂㄱㅇㅅㅊ')).toBe(true)
  expect(matches(item('안산', '별 산책', 2025), '', 'ㅄㅊ')).toBe(true)
  expect(matches(festival, '', 'ㅄㅊ')).toBe(false)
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

test('거른 해가 있을 때만 몇 번 열렸는지 적는다', () => {
  expect(held([2024])).toEqual({ span: '2024년', count: '' })
  expect(held([2022, 2023, 2024])).toEqual({ span: '2022~2024년', count: '' })
  expect(held([2022, 2024, 2025])).toEqual({ span: '2022~2025년', count: ' 중 3번' })
})
