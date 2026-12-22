import { expect, test } from 'vitest'
import { verdict } from './options'

test('공개 판정은 순증률의 방향에 맞춰 쓴다', () => {
  expect(verdict('공개', 0.1)).toContain('늘어난')
  expect(verdict('공개', -0.1)).toContain('줄어든')
})
