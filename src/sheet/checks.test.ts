import { expect, test } from 'vitest'
import type { FestivalDetail } from '../api/client'
import { checksFor } from './checks'

const detail = (over: object, festival: object = {}) =>
  ({
    overlaps: [],
    nearby: [],
    ...over,
    festival: { holiday_overlap: [], long_event_overlap: [], ...festival },
  }) as unknown as FestivalDetail

const texts = (value: FestivalDetail) => checksFor(value).map((check) => check.text)

test('겹친 일이 없어도 카드 매출의 한계는 알린다', () => {
  expect(texts(detail({}))).toEqual(['카드 매출에 없는 현금 매출과 주민 만족은 따로 확인하세요.'])
})

test('겹친 장기 축제는 이름만 쓴다', () => {
  expect(texts(detail({}, { long_event_overlap: ['수원-빛-축제-2025'] }))[0]).toBe('오래 열린 다른 축제와 겹쳤습니다: 빛-축제')
})

test('옆 동네는 줄었을 때만 손님이 옮겨 왔는지 묻는다', () => {
  const nearby = [
    { dong_name: '가동', change_pct: -0.01, change_won: -10_000_000 },
    { dong_name: '나동', change_pct: 0.02, change_won: 20_000_000 },
  ]
  const [down, up] = texts(detail({ nearby }))
  expect(down).toContain('손님이 옮겨 온 것인지')
  expect(up).toContain('줄지 않았습니다')
})
