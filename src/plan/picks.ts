const KEY = 'ref'
export const MAX_PICKS = 3

/** 기획 메모에 근거로 넣으려고 고른 축제. 뒤로 가거나 링크로 나눠도 남게 주소에 둔다. */
export const picksOf = (params: URLSearchParams) => [...new Set(params.getAll(KEY))].slice(0, MAX_PICKS)

/** 고르지 않은 축제는 더하고, 이미 고른 축제는 뺀다. 다 찼으면 더하지 않는다. */
export function togglePick(params: URLSearchParams, id: string) {
  const picks = picksOf(params)
  const next = new URLSearchParams(params)
  next.delete(KEY)
  const kept = picks.includes(id) ? picks.filter((pick) => pick !== id) : [...picks, id].slice(0, MAX_PICKS)
  for (const pick of kept) next.append(KEY, pick)
  return next
}

/** 고른 순서대로 축제를 찾는다. 모르는 id는 뺀다. */
export const pickedFrom = <T extends { event_id: string }>(items: T[], picks: string[]) =>
  picks.flatMap((id) => items.find((item) => item.event_id === id) ?? [])

/** 나란히 비교할 축제. 처음에 고른 지난 축제를 맨 앞에 두고, 참고할 축제는 고른 순서대로 놓는다. */
export const comparedIds = (params: URLSearchParams) =>
  [...new Set([params.get('from'), ...picksOf(params)])].filter((id) => id !== null && id !== '') as string[]
