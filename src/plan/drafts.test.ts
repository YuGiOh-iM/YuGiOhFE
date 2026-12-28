import { expect, test } from 'vitest'
import { draftOpinionKey, memoStorageKey, readDraftId, rememberDraft, savedDrafts } from './drafts'

function storage() {
  const rows = new Map<string, string>()
  return {
    get length() { return rows.size },
    key: (i: number) => [...rows.keys()][i] ?? null,
    getItem: (key: string) => rows.get(key) ?? null,
    setItem: (key: string, value: string) => void rows.set(key, value),
    removeItem: (key: string) => void rows.delete(key),
  }
}

test('기존 초안을 남겨 두고 새 초안마다 메모와 의견을 따로 보관한다', () => {
  const memory = storage()
  const legacy = memoStorageKey(null, 'legacy')
  memory.setItem(legacy, JSON.stringify({ name: '기존 초안' }))
  for (const [id, season] of [['draft-a', 'spring'], ['draft-b', 'winter']] as const) {
    rememberDraft(id, `draft=${id}&season=${season}`, id, true, memory)
  }
  expect(memoStorageKey(null, 'draft-a')).not.toBe(memoStorageKey(null, 'draft-b'))
  expect(draftOpinionKey(null, 'draft-a')).not.toBe(draftOpinionKey(null, 'draft-b'))
  expect(savedDrafts(memory)).toEqual(expect.arrayContaining([
    expect.objectContaining({ search: 'draft=legacy', name: '기존 초안' }),
    expect.objectContaining({ search: 'draft=draft-a&season=spring' }),
    expect.objectContaining({ search: 'draft=draft-b&season=winter' }),
  ]))
  rememberDraft('draft-b', 'draft=draft-b&season=winter', '', false, memory)
  expect(savedDrafts(memory).map(({ id }) => id)).toEqual(['draft-a', 'legacy'])
  expect(readDraftId(new URLSearchParams({ draft: '../invalid' }))).toBeNull()
})
