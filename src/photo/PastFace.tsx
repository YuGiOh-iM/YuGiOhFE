import type { FestivalItem } from '../api/client'
import { FestivalName, YearLabel } from '../components'
import { Ornament } from '../decor/Ornament'
import { budget } from '../format'
import { PHOTOS, thumbSrc } from './photos'

/** 지난 축제를 사진, 이름, 결산으로 알아보게 하는 머리. `tag`는 왜 이 축제인지 알리는 짧은 말이다. */
export function PastFace({ festival, tag }: { festival: FestivalItem; tag?: string }) {
  const photo = PHOTOS[festival.name]
  return (
    <span className="past-face">
      <span className="past-photo">
        {photo ? <img src={thumbSrc(photo)} alt="" loading="lazy" /> : <Ornament date={festival.start} />}
      </span>
      <span>
        {tag && <em>{tag}</em>}
        <b>
          <FestivalName name={festival.name} /> <YearLabel year={festival.year} />
        </b>
        <small>
          {festival.city}시, {festival.days}일
        </small>
        <small>
          결산 <strong>{budget(festival.budget_mwon)}</strong>
        </small>
      </span>
    </span>
  )
}
