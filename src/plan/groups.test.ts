import { expect, test } from 'vitest'
import { BUDGET_STEPS, intoSteps, LIFT_STEPS } from './groups'

const counts = (steps: typeof LIFT_STEPS, values: number[]) =>
  intoSteps(steps, values, (value) => value).map(({ items }) => items.length)

test('매출 변화는 0을 경계로 나누고 빠지는 값이 없다', () => {
  expect(counts(LIFT_STEPS, [0.623, 0.2, 0.1, 0.099, 0, -0.001, -0.1, -0.196])).toEqual([2, 1, 2, 2, 1])
})

test('결산은 구간의 시작 값부터 그 구간에 든다', () => {
  expect(counts(BUDGET_STEPS, [350, 499, 500, 1000, 1999, 2000, 3300])).toEqual([2, 1, 1, 1, 2])
})
