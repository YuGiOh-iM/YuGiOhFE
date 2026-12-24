/** 한 단계 위 화면의 주소. 메뉴에서 바로 가는 화면은 메뉴가 있으므로 null. */
export function parentOf(pathname: string): string | null {
  if (pathname === '/plan/memo') return '/plan'
  const [, festivals, eventId, page] = pathname.split('/')
  if (festivals !== 'festivals' || !eventId) return null
  return page ? `/festivals/${eventId}` : '/budget'
}
