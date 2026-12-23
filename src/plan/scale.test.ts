import { expect, test } from 'vitest'
import type { FestivalItem } from '../api/client'
import { type Estimated, liftScale, tally } from './scale'

const item = (lift_low: number, lift_high: number) => ({ lift_low, lift_high }) as Estimated

test('구간이 모두 0보다 커도 0을 축에 넣는다', () => {
  const position = liftScale([item(0.05, 0.1)])
  expect(position(0)).toBeGreaterThan(0)
  expect(position(0)).toBeLessThan(position(0.05))
  expect(position(0.1)).toBeLessThan(100)
})

test('추정한 축제를 판정마다 센다', () => {
  const lift = (status: string, value: number) => ({ status, lift_pct: value, lift_low: value, lift_high: value })
  const items = [lift('공개', 0.1), lift('공개', -0.1), lift('효과 불분명', 0.1), { status: '장기', lift_pct: null }]
  expect(tally(items as FestivalItem[])).toBe('증가 1, 감소 1, 불분명 1')
})
