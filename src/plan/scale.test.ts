import { expect, test } from 'vitest'
import type { FestivalItem } from '../api/client'
import { cutEnds, type Lift, liftScale, tally } from './scale'

const item = (lift_low: number, lift_high: number): Lift => ({ lift_low, lift_high, lift_pct: (lift_low + lift_high) / 2 })

test('구간이 모두 0보다 커도 0을 축에 넣는다', () => {
  const position = liftScale([item(0.05, 0.1)])
  expect(position(0)).toBeGreaterThan(0)
  expect(position(0)).toBeLessThan(position(0.05))
  expect(position(0.1)).toBeLessThan(100)
})

test('한 축제의 구간만 유난히 길면 끝을 자르고 추정값은 남긴다', () => {
  const far = { lift_low: 0.2, lift_pct: 0.8, lift_high: 1.8 }
  const others = [item(-0.3, 0.2), item(-0.1, 0.4), item(0, 0.5), item(-0.2, 0.3)]
  const position = liftScale([...others, far])
  expect(position(far.lift_high)).toBeGreaterThan(100)
  expect(position(far.lift_pct)).toBeLessThan(100)
  for (const other of others) expect(position(other.lift_high)).toBeLessThan(100)
  expect(cutEnds([...others, far])).toEqual({ low: false, high: true })
})

test('비슷한 구간끼리나 몇 건만 견줄 때는 자르지 않는다', () => {
  const alike = [item(-0.3, 0.2), item(-0.2, 0.4), item(0, 0.5), item(-0.2, 0.3), item(-0.25, 0.6)]
  expect(cutEnds(alike)).toEqual({ low: false, high: false })
  expect(cutEnds([item(-0.1, 0.1), item(0.2, 1.8)])).toEqual({ low: false, high: false })
})

test('추정한 축제를 판정마다 센다', () => {
  const lift = (status: string, value: number) => ({ status, lift_pct: value, lift_low: value, lift_high: value })
  const items = [lift('공개', 0.1), lift('공개', -0.1), lift('효과 불분명', 0.1), { status: '장기', lift_pct: null }]
  expect(tally(items as FestivalItem[])).toBe('증가 1, 감소 1, 불분명 1')
})
