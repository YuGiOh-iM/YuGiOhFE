import { expect, test } from 'vitest'
import type { CompositionItem, DailyItem, FestivalItem } from '../api/client'
import { amounts, beforeReason, change, effectLine, gap, grown, oneSidedNote, unclearLine, weekBefore, yearLine } from './story'

test('축제 전 7일과 실제 매출을 축제가 없었을 때와 견줘 말한다', () => {
  const { before, real } = amounts({ naive_pct: 0.5, lift_pct: 0.2 })
  expect([gap(before!), gap(real), gap(100.2)]).toEqual(['20% 적음', '20% 많음', '비슷함'])
})

test('판정이 분명하지 않으면 늘었다고 말하지 않는다', () => {
  expect(effectLine({ lift_pct: 0.239, status: '공개' })).toContain('1.24배가 팔린')
  expect(effectLine({ lift_pct: 0.057, status: '효과 불분명' })).toContain('축제가 없어도 생길 수 있습니다')
  expect(effectLine({ lift_pct: 0.003, status: '효과 불분명' })).toContain('거의 같게')
})

test('축제 전 7일과 견준 숫자가 왜 다른지 방향에 맞춰 쓴다', () => {
  expect(beforeReason({ naive_pct: 1, lift_pct: 0.25, status: '공개' }, null)).toContain('60% 더 팔렸을 때')
  expect(beforeReason({ naive_pct: -0.3, lift_pct: 0.4, status: '공개' }, null)).toContain('50% 덜 팔렸을 때')
  expect(beforeReason({ naive_pct: 0.21, lift_pct: 0.24, status: '공개' }, null)).toContain('크게 다르지 않습니다')
})

test('분명하지 않은 추정치는 많고 적음보다 우연일 수 있음을 함께 말한다', () => {
  expect(unclearLine(0.071)).toBe('추정치는 7.1% 많지만, 이 정도 차이는 축제가 없어도 생길 수 있습니다.')
  expect(unclearLine(-0.061)).toContain('6.1% 적지만')
  expect(unclearLine(0.0004)).toContain('거의 같습니다')
})

test('축제 전 7일이 예측과 많이 달랐으면 요일과 날씨만으로 설명하지 않는다', () => {
  const day = (date: string, actual: number, predicted: number) => ({ date, actual, predicted, low: 0, high: 2 }) as DailyItem
  const festival = { start: '2025-10-09', end: '2025-10-10' }
  const daily = [day('2025-10-07', 1.4, 1), day('2025-10-08', 1.4, 1), day('2025-10-09', 0.9, 0.6), day('2025-10-10', 0.9, 0.6), day('2025-10-11', 1, 1)]
  const week = weekBefore(daily, festival)!
  expect([week.shift, week.surprise].map((value) => value.toFixed(2))).toEqual(['-0.40', '0.40'])
  const result = { naive_pct: 0.9 / 1.4 - 1, lift_pct: 0.5, status: '공개' as const }
  expect(beforeReason(result, week)).toContain('예측보다 40% 많았던 영향')
  expect(beforeReason(result, { shift: -0.55, surprise: 0.02 })).not.toContain('영향도')
  expect(weekBefore([], festival)).toBeNull()
})

const year = (value: number, lift: number, half: number) =>
  ({ year: value, start: `${value}-09-01`, status: '공개', lift_pct: lift, lift_low: lift - half, lift_high: lift + half }) as FestivalItem

test('추정 범위가 겹치면 어느 해가 컸다고 하지 않는다', () => {
  const now = year(2025, 0.3, 0.05)
  expect(yearLine([year(2024, 0.1, 0.05), now], now)).toContain('커진 것으로')
  expect(yearLine([year(2024, 0.5, 0.05), now], now)).toContain('작아진 것으로')
  expect(yearLine([year(2024, 0.28, 0.05), now], now)).toContain('가리기 어렵습니다')
  expect(yearLine([now], now)).toBeNull()
})

test('비중이 1%p 넘게 커진 것만 종류마다 하나씩 고른다', () => {
  const row = (kind: string, label: string, before: number, during: number) => ({ kind, label, before, during }) as CompositionItem
  const rows = [row('시간대', '낮', 0.5, 0.48), row('시간대', '저녁', 0.2, 0.23), row('업종', '음식', 0.4, 0.405)]
  expect(grown(rows).map(({ ask, label }) => [ask, label])).toEqual([['언제', '저녁']])
})

test('결론의 큰 글자는 부호 대신 많고 적음을 말로 쓴다', () => {
  expect(change(0.374)).toBe('37.4% 많았습니다')
  expect(change(-0.107)).toBe('10.7% 적었습니다')
  expect(change(0.0004)).toBe('거의 같았습니다')
})

test('늘 때와 줄 때를 똑같이 반올림한다', () => {
  expect([gap(100 * 1.035), gap(106.5), gap(93.5)]).toEqual(['4% 많음', '7% 많음', '7% 적음'])
})

test('구간이 0%에 걸치지 않는데 불분명할 때만 까닭을 적는다', () => {
  const note = (status: '공개' | '효과 불분명', lift_low: number, lift_high: number) => oneSidedNote({ status, lift_low, lift_high })
  expect(note('효과 불분명', 0.027, 0.244)).toContain('모두 늘어난 쪽이지만')
  expect(note('효과 불분명', -0.05, 0.1)).toBeNull()
  expect(note('공개', 0.03, 0.25)).toBeNull()
})
