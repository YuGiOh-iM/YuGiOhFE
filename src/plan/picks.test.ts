import { expect, test } from 'vitest'
import { comparedIds, pickedFrom, picksOf, togglePick } from './picks'

test('고른 축제를 주소에 더하고 빼며 다른 조건은 그대로 둔다', () => {
  const one = togglePick(new URLSearchParams('season=autumn'), 'a')
  expect(one.toString()).toBe('season=autumn&ref=a')
  expect(picksOf(togglePick(one, 'b'))).toEqual(['a', 'b'])
  expect(togglePick(one, 'a').toString()).toBe('season=autumn')
})

test('세 개까지만 고른다', () => {
  const full = new URLSearchParams('ref=a&ref=b&ref=c')
  expect(picksOf(togglePick(full, 'd'))).toEqual(['a', 'b', 'c'])
  expect(picksOf(new URLSearchParams('ref=a&ref=a&ref=b&ref=c&ref=d'))).toEqual(['a', 'b', 'c'])
})

test('고른 순서를 지키고 모르는 축제는 뺀다', () => {
  expect(pickedFrom([{ event_id: 'a' }, { event_id: 'b' }], ['b', 'x', 'a'])).toEqual([{ event_id: 'b' }, { event_id: 'a' }])
})

test('처음에 고른 축제를 맨 앞에 두고 견준다', () => {
  expect(comparedIds(new URLSearchParams('from=a&ref=b&ref=a&ref=c'))).toEqual(['a', 'b', 'c'])
  expect(comparedIds(new URLSearchParams('ref=b'))).toEqual(['b'])
})
