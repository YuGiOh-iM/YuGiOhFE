import { expect, test } from 'vitest'
import type { FestivalDetail } from '../api/client'
import { checksFor, dependsOnMethod, mixedNote } from './checks'

const detail = (over: object, festival: object = {}) =>
  ({
    overlaps: [],
    nearby: null,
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

test('옆 동네는 줄었다고 판정됐을 때만 손님이 옮겨 왔는지 묻는다', () => {
  expect(texts(detail({ nearby: { verdict: '줄었다' } }))[0]).toContain('손님이 축제가 열린 동으로 옮겨 온 것인지')
  expect(texts(detail({ nearby: { verdict: '구분 안 됨' } }))).toHaveLength(1)
  expect(texts(detail({ nearby: { verdict: '늘었다' } }))).toHaveLength(1)
})

const overlap = (kind: string, note: string) => ({ kind, start: null, end: null, note, source_url: null })

test('겹친 일 목록에 있는 공휴일과 장기 축제는 한 번만 쓴다', () => {
  const overlaps = [overlap('공휴일', '한글날'), overlap('장기 축제', '빛 축제와 기간이 겹칩니다.')]
  const festival = { holiday_overlap: ['한글날'], long_event_overlap: ['수원-빛축제-2025'] }
  expect(texts(detail({ overlaps }, festival))).toHaveLength(3)
})

test('방법에 따라 판정이 달라지는 것은 겹친 일의 영향이라고 쓰지 않는다', () => {
  const value = detail({ overlaps: [overlap('방법에 따라 다름', '단순 이중차분으로는 같은 판정이 나오지 않습니다.')] })
  expect(dependsOnMethod(value)).toBe(true)
  expect(mixedNote(value)).toBeNull()
  expect(texts(value)[0]).toBe('방법에 따라 다름: 더 간단한 계산 방법으로는 같은 판정이 나오지 않습니다.')
  expect(dependsOnMethod(detail({}))).toBe(false)
})

test('겹친 일은 쉬운 말로 쓰고, 영향이 섞였을 수 있다는 말은 한 번만 한다', () => {
  const value = detail({
    overlaps: [overlap('장기 축제', '수원화성 미디어아트와(과) 기간이 겹칩니다.'), overlap('지역화폐 혜택', '9/27~30 순증률 +21.8%.')],
  })
  expect(texts(value).slice(0, 2)).toEqual([
    '장기 축제: 수원화성 미디어아트와 기간이 겹칩니다.',
    '지역화폐 혜택: 9/27~30 매출 효과 +21.8%.',
  ])
  expect(mixedNote(value)).toContain('섞였을 수 있습니다')
})
