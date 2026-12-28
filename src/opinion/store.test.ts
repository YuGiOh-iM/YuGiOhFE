import { expect, test } from 'vitest'
import { loadOpinion, saveOpinion } from './store'

function fakeStorage() {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}
const EMPTY = { choice: '', text: '', author: '', checked: [] }

test('축제마다 따로 저장하고 다시 읽는다', () => {
  const storage = fakeStorage()
  const opinion = { choice: '줄임', text: '첫째 줄\n둘째 줄', author: '홍길동', checked: ['강한 비'] }
  saveOpinion('가', opinion, storage)
  expect(loadOpinion('가', storage)).toEqual(opinion)
  expect(loadOpinion('나', storage)).toEqual(EMPTY)
})

test('모두 지우면 저장한 것도 지운다', () => {
  const storage = fakeStorage()
  saveOpinion('가', { ...EMPTY, text: '의견' }, storage)
  saveOpinion('가', EMPTY, storage)
  expect(storage.items.size).toBe(0)
})

test('깨진 값은 빈 의견으로 읽는다', () => {
  const storage = fakeStorage()
  for (const broken of ['{', 'null', '{"text":3}', '{"checked":"가"}']) {
    storage.setItem('opinion:가', broken)
    expect(loadOpinion('가', storage)).toEqual(EMPTY)
  }
})
