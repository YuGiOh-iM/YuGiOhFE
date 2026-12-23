import { expect, test } from 'vitest'
import { type Estimated, liftScale } from './scale'

const item = (lift_low: number, lift_high: number) => ({ lift_low, lift_high }) as Estimated

test('구간이 모두 0보다 커도 0을 축에 넣는다', () => {
  const position = liftScale([item(0.05, 0.1)])
  expect(position(0)).toBeGreaterThan(0)
  expect(position(0)).toBeLessThan(position(0.05))
  expect(position(0.1)).toBeLessThan(100)
})
