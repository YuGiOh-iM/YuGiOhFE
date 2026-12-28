import { expect, test } from 'vitest'
import { budgetSpread } from './budgets'

test('가운데 값과 가운데 절반의 범위를 구한다', () => {
  expect(budgetSpread([500, 100, 300, 200, 400])).toEqual({ min: 100, max: 500, median: 300, middle: { from: 200, to: 400 } })
  expect(budgetSpread([100, 200, 300, 400, 500, 600])).toMatchObject({ median: 350, middle: { from: 225, to: 475 } })
})

test('사례가 적으면 보통 범위를 말하지 않는다', () => {
  expect(budgetSpread([100, 300])).toEqual({ min: 100, max: 300, median: 200, middle: null })
  expect(budgetSpread([])).toBeNull()
})
