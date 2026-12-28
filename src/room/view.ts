import type { View } from './room'

/** 검토서는 예산 검토에 속하지만, 기획하다가 연 검토서는 이 값을 들고 가서 축제 기획에 머문다. */
export const IN_PLAN = { view: 'plan' } as const

/** 주소가 어느 메뉴에 속하는지. 돌아보기는 축제 주소 아래에 있지만 기획의 첫 단계다. */
export function viewOf({ pathname, state }: { pathname: string; state?: unknown }): View {
  if (pathname === '/') return 'tree'
  if (/^\/plan|\/review$/.test(pathname)) return 'plan'
  const kept = (state as { view?: unknown } | null | undefined)?.view === IN_PLAN.view
  return kept && pathname.startsWith('/festivals/') ? 'plan' : 'budget'
}
