import { expect, test } from 'vitest'
import { COLUMNS, evenTicks, stackDots } from './dots'

const dot = (value: number, clear = false) => ({ value, clear })
const stack = (items: ReturnType<typeof dot>[]) => stackDots(items, (item) => item.value, (item) => item.clear)

test('모든 점이 칸 안에 있고, 0을 경계로 늘고 준 축제가 나뉜다', () => {
  const { dots, at } = stack([-0.171, -0.001, 0, 0.001, 0.3, 0.825].map((value) => dot(value)))
  for (const { item, column } of dots) {
    expect(column).toBeGreaterThanOrEqual(0)
    expect(column).toBeLessThan(COLUMNS)
    expect(column < at(0)).toBe(item.value < 0)
  }
})

test('비슷한 축제는 위로 쌓고 판정이 분명한 축제를 아래에 둔다', () => {
  const { dots, rows } = stack([dot(0.1), dot(0.1001, true), dot(0.5)])
  expect(dots.map(({ item, row }) => [item.clear, row])).toEqual([[false, 1], [true, 0], [false, 0]])
  expect(rows).toBe(2)
})

test('모두 줄었거나 한 건뿐이어도 그린다', () => {
  for (const values of [[-0.2, -0.1], [0.1], [0]]) {
    const { dots, at } = stack(values.map((value) => dot(value)))
    expect(at(0)).toBeLessThan(COLUMNS)
    for (const { column } of dots) expect(column).toBeLessThan(COLUMNS)
  }
})

test('눈금은 0에서 고르게 떨어지고 다섯 개를 넘지 않는다', () => {
  expect(evenTicks(0, 2510, [100, 200, 500, 1000, 2000])).toEqual([0, 1000, 2000])
  expect(evenTicks(0, 2220, [100, 200, 500, 1000, 2000])).toEqual([0, 500, 1000, 1500, 2000])
  expect(evenTicks(-0.171, 0.825, [0.05, 0.1, 0.2, 0.25, 0.5]).map((tick) => Math.round(tick * 100) + 0)).toEqual([0, 20, 40, 60, 80])
})
