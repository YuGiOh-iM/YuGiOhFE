/** 한 단계 위 화면의 주소. 메뉴에서 바로 가는 화면은 메뉴가 있으므로 null. */
export function parentOf(pathname: string): string | null {
  if (pathname === '/plan/memo' || pathname === '/plan/compare') return '/plan/similar'
  if (pathname === '/plan/similar') return '/plan'
  const [, festivals, eventId, page] = pathname.split('/')
  if (festivals !== 'festivals' || !eventId) return null
  // 돌아보기는 기획의 첫 단계에서 축제를 고르면 나온다.
  if (page === 'review') return '/plan'
  return page ? `/festivals/${eventId}` : '/budget'
}
