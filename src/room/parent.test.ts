import { expect, test } from 'vitest'
import { parentOf } from './parent'

test('안쪽 화면은 한 단계 위로 간다', () => {
  expect(parentOf('/festivals/%EC%88%98%EC%9B%90/questions')).toBe('/festivals/%EC%88%98%EC%9B%90')
  expect(parentOf('/festivals/a/review')).toBe('/plan')
  expect(parentOf('/festivals/a')).toBe('/budget')
  expect(parentOf('/plan/memo')).toBe('/plan/similar')
  expect(parentOf('/plan/compare')).toBe('/plan/similar')
  expect(parentOf('/plan/similar')).toBe('/plan')
})

test('메뉴에 있는 화면에는 뒤로 가기를 두지 않는다', () => {
  for (const path of ['/', '/budget', '/plan']) expect(parentOf(path)).toBeNull()
})
