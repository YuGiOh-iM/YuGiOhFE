import { Link } from 'react-router'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget, pct } from '../format'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { isEstimated } from '../plan/scale'
import type { FestivalRow, summarize } from './compare'

type Props = {
  rows: FestivalRow[]
  sum: ReturnType<typeof summarize>
  city: string
  /** 분석한 전체에서 효과가 없어도 우연히 증가나 감소로 나올 수 있는 건수 */
  chance: number | undefined
}

/** 목록을 보기 전에 읽는 결론. 매출이 늘어난 것으로 추정된 축제만 사진으로 보인다. */
export function Findings({ rows, sum, city, chance }: Props) {
  const up = rows.map((row) => row.latest).filter(isEstimated).filter((item) => item.status === '공개' && item.lift_pct > 0)
  const others = [
    sum.down > 0 && `${sum.down}개는 매출이 줄어든 것으로 추정됩니다.`,
    sum.unclear > 0 && `${sum.unclear}개는 효과가 분명하지 않습니다. 효과가 없다는 뜻은 아닙니다.`,
    sum.unjudged > 0 && `${sum.unjudged}개는 판정하지 않았습니다.`,
  ].filter(Boolean)
  return (
    <div className="findings" aria-live="polite">
      <p className="findings-main">
        {city && `${city}시 `}축제 {sum.count}개 가운데{' '}
        {up.length > 0 ? (
          <>
            <strong>{up.length}개</strong>에서 매출이 늘어난 것으로 추정됩니다.
          </>
        ) : (
          '매출이 늘어난 것으로 추정된 축제는 없습니다.'
        )}
      </p>
      <p>
        {others.join(' ')}
        {sum.total !== null && ` 결산을 공시한 ${sum.count - sum.unknown}개의 합계는 ${budget(sum.total)}입니다.`}
      </p>
      {up.length > 0 && (
        <>
          <ul>
            {up.map((item) => (
              <li key={item.event_id}>
                <Link to={festivalPath(item.event_id)}>
                  <span className="findings-photo">
                    {PHOTOS[item.name] ? <img src={thumbSrc(PHOTOS[item.name]!)} alt="" /> : <Ornament date={item.start} />}
                  </span>
                  <b>{item.name}</b>
                  <span>
                    매출 {pct(item.lift_pct)}
                    <small>{item.budget_mwon === null ? '결산 공시 없음' : `결산 ${budget(item.budget_mwon)}`}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p>
            축제마다 가장 최근 해의 추정값입니다.
            {chance !== undefined &&
              ` 분석한 전체에서 ${chance < 1 ? '1건 미만' : `최대 약 ${Math.round(chance)}건`}은 효과가 없어도 우연히 증가나 감소로 나올 수 있습니다.`}
          </p>
        </>
      )}
    </div>
  )
}
