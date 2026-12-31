import { expect, test } from 'vitest'
import type { FestivalItem } from '../api/client'
import { rangeOf, tally } from './scale'

test('작은 변화만 있으면 막대가 부풀지 않게 +30%까지 축에 넣는다', () => {
  expect(rangeOf([0.05, 0.1])).toEqual({ low: 0, span: 0.3 })
})

test('줄어든 축제가 있으면 0%의 왼쪽까지 축에 넣는다', () => {
  expect(rangeOf([-0.2, 0.6])).toEqual({ low: -0.2, span: 0.8 })
})

test('추정한 축제를 판정마다 센다', () => {
  const lift = (status: string, value: number) => ({ status, lift_pct: value, lift_low: value, lift_high: value })
  const items = [lift('공개', 0.1), lift('공개', -0.1), lift('효과 불분명', 0.1), { status: '장기', lift_pct: null }]
  expect(tally(items as FestivalItem[])).toBe('매출 증가 1, 매출 감소 1, 판단 보류 1')
})
