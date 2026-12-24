import { expect, test } from 'vitest'
import { dailyTicks } from './ticks'

test('눈금은 실제 매출과 예측 범위를 모두 담는다', () => {
  expect(dailyTicks([{ actual: 1.64, low: 0.72, high: 1.3 }])).toEqual([0.5, 0.75, 1, 1.25, 1.5, 1.75])
})

test('값이 모두 같아도 눈금이 둘 이상이다', () => {
  expect(dailyTicks([{ actual: 1, low: 1, high: 1 }])).toEqual([1, 1.05])
})
