export type Opinion = { choice: string; text: string; author: string }

const EMPTY: Opinion = { choice: '', text: '', author: '' }
const name = (key: string) => `opinion:${key}`

/** 저장한 의견을 읽는다. 저장이 막혔거나 모르는 값이면 빈 의견으로 본다. */
export function loadOpinion(key: string, storage: Pick<Storage, 'getItem'> = localStorage): Opinion {
  try {
    const saved: unknown = JSON.parse(storage.getItem(name(key)) ?? '{}')
    if (typeof saved !== 'object' || saved === null) return EMPTY
    const read = (field: keyof Opinion) => {
      const value = (saved as Record<string, unknown>)[field]
      return typeof value === 'string' ? value : ''
    }
    return { choice: read('choice'), text: read('text'), author: read('author') }
  } catch {
    return EMPTY
  }
}

/** 이 브라우저에만 남긴다. 다 지우면 저장한 것도 지운다. */
export function saveOpinion(key: string, opinion: Opinion, storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage) {
  try {
    if (opinion.choice || opinion.text || opinion.author) storage.setItem(name(key), JSON.stringify(opinion))
    else storage.removeItem(name(key))
  } catch {
    // 저장이 막힌 브라우저에서도 쓰고 인쇄할 수 있다.
  }
}
