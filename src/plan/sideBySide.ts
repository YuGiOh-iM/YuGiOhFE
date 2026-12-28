import type { FestivalDetail, FestivalItem, ReviewKeyword } from '../api/client'
import { keywordsOf } from '../review/overview'
import { isEstimated, type Estimated } from './scale'

const FOOD = '음식'
/** 한 사람의 말을 여러 축제의 공통점으로 읽지 않게, 이만큼 나온 말만 센다. */
const HEARD = 2

/** 음식 업종의 결과를 전체 매출과 같은 모양으로 바꾼다. 축제는 판정했는데 음식 결과만 없으면 null이다. */
export function foodOf({ festival, results }: Pick<FestivalDetail, 'festival' | 'results'>): FestivalItem | null {
  const food = results.find((row) => row.category === FOOD)
  if (food) return { ...festival, ...food }
  return isEstimated(festival) ? null : festival
}

/** 늘거나 준 것이 분명한 결과. 막대는 이것만 그려, 불분명한 축제끼리 길이로 견주지 않게 한다. */
export const isClear = (item: FestivalItem | null): item is Estimated & { status: '공개' } =>
  item !== null && isEstimated(item) && item.status === '공개'

/** 두 축제 이상의 후기에 함께 나온 아쉬웠던 점. 많은 축제에 나온 것부터 놓는다. */
export function sharedComplaints(details: Pick<FestivalDetail, 'reviews'>[]): { keyword: ReviewKeyword['keyword']; festivals: number }[] {
  const heard = details.flatMap(({ reviews }) =>
    reviews?.verdict ? keywordsOf(reviews, '아쉬웠던 점').filter((row) => row.count >= HEARD).map((row) => row.keyword) : [],
  )
  return [...Map.groupBy(heard, (keyword) => keyword)]
    .map(([keyword, found]) => ({ keyword, festivals: found.length }))
    .filter(({ festivals }) => festivals > 1)
    .sort((a, b) => b.festivals - a.festivals)
}
