import type { FestivalDetail } from '../api/client'
import { period } from '../format'

export type Check = { text: string; source?: string }

/** 예산을 정하기 전에 확인할 것. 순증 추정에 섞였을 수 있는 일을 먼저 쓴다. */
export function checksFor({ festival, overlaps, nearby }: FestivalDetail): Check[] {
  // event_id는 `시-축제 이름-연도`이다.
  const others = festival.long_event_overlap.map((id) => id.split('-').slice(1, -1).join('-'))
  return [
    ...overlaps.map(({ kind, start, end, note, source_url }) => ({
      text: `${kind}${start && end ? ` (${period(start, end)})` : ''}: ${note} 순증 추정에 이 영향이 섞였을 수 있습니다.`,
      source: source_url ?? undefined,
    })),
    ...(festival.holiday_overlap.length > 0
      ? [{ text: `공휴일과 겹쳤습니다: ${festival.holiday_overlap.join(', ')}` }]
      : []),
    ...(others.length > 0 ? [{ text: `오래 열린 다른 축제와 겹쳤습니다: ${others.join(', ')}` }] : []),
    ...(nearby?.verdict === '줄었다'
      ? [{ text: '옆 동네 매출이 줄었습니다. 손님이 축제가 열린 동으로 옮겨 온 것인지 확인하세요.' }]
      : []),
    { text: '카드 매출에 없는 현금 매출과 주민 만족은 따로 확인하세요.' },
  ]
}
