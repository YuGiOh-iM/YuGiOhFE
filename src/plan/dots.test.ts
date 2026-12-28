import { expect, test } from 'vitest'
import { COLUMNS, stackDots } from './dots'

const dot = (lift_pct: number, status: '공개' | '효과 불분명' = '효과 불분명') => ({ lift_pct, status })

test('모든 점이 칸 안에 있고, 0을 경계로 늘고 준 축제가 나뉜다', () => {
  const values = [-0.171, -0.001, 0, 0.001, 0.3, 0.825]
  const { dots, zero } = stackDots(values.map((value) => dot(value)))
  for (const { item, column } of dots) {
    expect(column).toBeGreaterThanOrEqual(0)
    expect(column).toBeLessThan(COLUMNS)
    expect(column < zero).toBe(item.lift_pct < 0)
  }
})

test('비슷한 축제는 위로 쌓고 판정이 분명한 축제를 아래에 둔다', () => {
  const { dots } = stackDots([dot(0.1), dot(0.1001, '공개'), dot(0.5)])
  expect(dots.map(({ item, row }) => [item.status, row])).toEqual([['효과 불분명', 1], ['공개', 0], ['효과 불분명', 0]])
})

test('모두 줄었거나 한 건뿐이어도 그린다', () => {
  for (const values of [[-0.2, -0.1], [0.1], [0]]) {
    const { dots, zero } = stackDots(values.map((value) => dot(value)))
    expect(zero).toBeLessThan(COLUMNS)
    for (const { column } of dots) expect(column).toBeLessThan(COLUMNS)
  }
})
