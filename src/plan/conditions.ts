import type { FestivalItem } from '../api/client'
import type { SimilarFilter } from '../api/queries'

type Key = 'length' | 'season' | 'place' | 'holiday'

/** 새 축제의 조건 네 가지. 값은 API의 A-04 요청과 같다. */
export const CONDITIONS: readonly { key: Key; label: string; options: readonly (readonly [value: string, label: string])[] }[] = [
  { key: 'length', label: '기간', options: [['short', '1~3일'], ['week', '4~10일']] },
  { key: 'season', label: '계절', options: [['spring', '봄'], ['summer', '여름'], ['autumn', '가을'], ['winter', '겨울']] },
  { key: 'place', label: '장소', options: [['dong', '동 지역'], ['eupmyeon', '읍·면 지역']] },
  { key: 'holiday', label: '공휴일', options: [['true', '겹침'], ['false', '안 겹침']] },
]

/** 주소에서 조건을 읽는다. 모르는 값은 고르지 않은 것으로 본다. */
export function toFilter(params: URLSearchParams): SimilarFilter {
  const known = Object.fromEntries(
    CONDITIONS.flatMap(({ key, options }) => {
      const value = params.get(key)
      return options.some(([option]) => option === value) ? [[key, key === 'holiday' ? value === 'true' : value]] : []
    }),
  )
  return known as SimilarFilter
}

/** 지난 축제나 조건을 하나라도 골라 둔 주소인지 */
export const hasPlan = (params: URLSearchParams) => ['from', ...CONDITIONS.map(({ key }) => key)].some((key) => params.has(key))

/** 고른 조건을 읽을 말로 바꾼다. 예: 기간 1~3일 */
export const chosenLabels = (params: URLSearchParams) =>
  CONDITIONS.flatMap(({ key, label, options }) => {
    const chosen = options.find(([option]) => option === params.get(key))
    return chosen ? [`${label} ${chosen[1]}`] : []
  })

const SEASONS = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter']
const seasonOf = (start: string) => SEASONS[Number(start.slice(5, 7)) - 1] ?? ''

export function caseConditions(item: FestivalItem) {
  const season = CONDITIONS.find(({ key }) => key === 'season')?.options.find(([value]) => value === seasonOf(item.start))?.[1]
  const district = item.main_dong_name?.match(/동$/) ? '동 지역'
    : item.main_dong_name?.match(/[읍면]$/) ? '읍·면 지역' : '행정구역 미상'
  return [`${item.days}일`, season, district, item.holiday_overlap.length > 0 ? '공휴일 겹침' : '공휴일 안 겹침']
    .flatMap((text) => (text ? [text.replaceAll(' ', '\u00a0')] : [])).join(' · ')
}

/** 지난 축제에서 시작해 같은 조건으로 비슷한 축제를 찾는 주소 */
export function planPath(
  festival: Pick<FestivalItem, 'event_id' | 'type' | 'start' | 'main_dong_name' | 'holiday_overlap'>,
  current?: URLSearchParams,
) {
  if (current?.get('from') === festival.event_id) return `/plan/similar?${current}`
  const params = new URLSearchParams({ from: festival.event_id })
  if (festival.type !== '장기') params.set('length', festival.type === '주말 단발형' ? 'short' : 'week')
  params.set('season', seasonOf(festival.start))
  if (festival.main_dong_name) params.set('place', festival.main_dong_name.endsWith('동') ? 'dong' : 'eupmyeon')
  params.set('holiday', String(festival.holiday_overlap.length > 0))
  return `/plan/similar?${params}`
}

/** 새 축제의 시작 화면을 다시 열어도 조건과 참고 축제를 보관한다. */
export const planStartPath = (search: string) => (search ? `/plan?resume=1&${search}` : '/plan')
