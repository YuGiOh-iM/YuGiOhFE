import type { FestivalDetail } from '../api/client'
import { kindName, overlapText } from './overlap'

export type Check = { text: string; source?: string }

// 축제와 겹친 일이 아니라서, 매출 효과에 섞였을 수 있다고 하지 않는 종류
const METHOD = '방법에 따라 다름'
const NOT_EVENTS = [METHOD, '데이터 기간']

/** 다른 계산 방법으로는 판정이 달라지는 축제인지 */
export const dependsOnMethod = ({ overlaps }: FestivalDetail) => overlaps.some(({ kind }) => kind === METHOD)

/** 축제와 겹쳐 매출 효과에 섞였을 수 있는 일의 종류 */
export const eventKinds = ({ overlaps }: FestivalDetail) =>
  overlaps.map(({ kind }) => kindName(kind)).filter((kind) => !NOT_EVENTS.includes(kind))

/** 매출 효과에 섞였을 수 있는 일이 있으면 목록 앞에 한 번만 알린다. */
export const mixedNote = (detail: FestivalDetail) =>
  eventKinds(detail).length > 0 ? '축제와 겹친 일의 영향이 매출 효과 추정에 섞였을 수 있습니다.' : null

/** 예산을 정하기 전에 확인할 것. 매출 효과에 섞였을 수 있는 일을 먼저 쓴다. */
export function checksFor({ festival, overlaps, nearby }: FestivalDetail): Check[] {
  // event_id는 `시-축제 이름-연도`이다.
  const others = festival.long_event_overlap.map((id) => id.split('-').slice(1, -1).join('-'))
  // 같은 일이 겹친 일 목록에도 있으면 한 번만 쓴다.
  const listed = new Set(overlaps.map(({ kind }) => kind))
  return [
    ...overlaps.map((overlap) => ({ text: overlapText(overlap), source: overlap.source_url ?? undefined })),
    ...(festival.holiday_overlap.length > 0 && !listed.has('공휴일')
      ? [{ text: `공휴일과 겹쳤습니다: ${festival.holiday_overlap.join(', ')}` }]
      : []),
    ...(others.length > 0 && !listed.has('장기 축제') ? [{ text: `오래 열린 다른 축제와 겹쳤습니다: ${others.join(', ')}` }] : []),
    ...(nearby?.verdict === '줄었다'
      ? [{ text: '옆 동네 매출이 줄었습니다. 손님이 축제가 열린 동으로 옮겨 온 것인지 확인하세요.' }]
      : []),
    { text: '카드 매출에 없는 현금 매출과 주민 만족은 따로 확인하세요.' },
  ]
}
