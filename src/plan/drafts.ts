import { loadOpinion } from '../opinion/store'

const LEGACY = 'legacy'
const INDEX_PREFIX = 'plan-draft-entry:'
const LEGACY_MEMO_KEY = 'plan-memo'
const LEGACY_OPINION_KEY = '기획 메모'

type DraftLink = { id: string; search: string; name: string; updatedAt: number }
type ReadStorage = Pick<Storage, 'getItem' | 'length' | 'key'>

export const newDraftId = () => crypto.randomUUID()

export function readDraftId(params: URLSearchParams) {
  const id = params.get('draft')
  return id && /^[a-z0-9-]{1,48}$/i.test(id) ? id : null
}

export function memoStorageKey(from: string | null, draftId: string | null) {
  if (from) return `${LEGACY_MEMO_KEY}:${from}`
  return draftId && draftId !== LEGACY ? `${LEGACY_MEMO_KEY}:new:${draftId}` : LEGACY_MEMO_KEY
}

export function draftOpinionKey(from: string | null, draftId: string | null) {
  if (from) return `${LEGACY_OPINION_KEY}-${from}`
  return draftId && draftId !== LEGACY ? `${LEGACY_OPINION_KEY}-새 축제-${draftId}` : LEGACY_OPINION_KEY
}

export function rememberDraft(id: string, search: string, name: string, hasContent: boolean, storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage) {
  try {
    const key = INDEX_PREFIX + id
    if (hasContent) storage.setItem(key, JSON.stringify({ id, search, name: name.trim(), updatedAt: Date.now() }))
    else storage.removeItem(key)
  } catch {
    // 브라우저 저장이 막혀도 메모를 쓰고 인쇄할 수 있다.
  }
}

function legacyDraft(storage: ReadStorage): DraftLink | null {
  try {
    const saved = JSON.parse(storage.getItem(LEGACY_MEMO_KEY) ?? '{}') as Record<string, unknown> | null
    const opinion = loadOpinion(LEGACY_OPINION_KEY, storage)
    const hasText = Object.values(saved ?? {}).some((value) => typeof value === 'string' && value.trim())
    if (!hasText && !opinion.text.trim() && !opinion.author.trim()) return null
    return { id: LEGACY, search: 'draft=legacy', name: typeof saved?.name === 'string' ? saved.name.trim() : '', updatedAt: 0 }
  } catch {
    return null
  }
}

function draftEntry(raw: string): DraftLink | null {
  try {
    const saved = JSON.parse(raw) as Partial<DraftLink> | null
    if (!saved?.id || typeof saved.search !== 'string' || typeof saved.name !== 'string' ||
        typeof saved.updatedAt !== 'number' || readDraftId(new URLSearchParams(saved.search)) !== saved.id) return null
    return { id: saved.id, search: saved.search, name: saved.name, updatedAt: saved.updatedAt }
  } catch {
    return null
  }
}

export function savedDrafts(storage: ReadStorage = localStorage): DraftLink[] {
  try {
    const drafts: DraftLink[] = []
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (!key?.startsWith(INDEX_PREFIX)) continue
      const saved = draftEntry(storage.getItem(key) ?? '{}')
      if (saved) drafts.push(saved)
    }
    const legacy = drafts.some(({ id }) => id === LEGACY) ? null : legacyDraft(storage)
    if (legacy) drafts.push(legacy)
    return drafts.sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}
