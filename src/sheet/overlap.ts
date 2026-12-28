import type { FestivalDetail } from '../api/client'
import { period } from '../format'

type Overlap = FestivalDetail['overlaps'][number]

const hasFinal = (word: string) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0

/** 결과에 적힌 말을 화면에서 쓰는 쉬운 말로 바꾼다. 뜻과 숫자는 그대로 둔다. */
const plain = (text: string) =>
  text
    .replace(/([가-힣])와\(과\)/g, (_, last: string) => `${last}${hasFinal(last) ? '과' : '와'}`)
    .replaceAll('단순 이중차분으로는', '더 간단한 계산 방법으로는')
    .replaceAll('지금 모델', '이 검토서에서는')
    .replaceAll('이전 모델', '앞서 쓰던 계산 방법으로는')
    .replaceAll('순증률', '매출 효과')
    .replaceAll('개최 동', '축제가 열린 동')

export const kindName = (kind: string) => plain(kind)

/** 축제와 겹친 일 하나를 종류, 날짜, 내용으로 쓴다. */
export const overlapText = ({ kind, start, end, note }: Overlap) =>
  `${plain(kind)}${start && end ? ` (${period(start, end)})` : ''}: ${plain(note)}`
