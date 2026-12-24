import type { FestivalItem } from '../api/client'
import { PHOTOS, photoSrc } from './photos'

/** 다가간 트리 옆에 거는 축제 사진. 쓸 수 있는 사진이 없는 축제는 비워 둔다. */
export function FestivalPhoto({ festival }: { festival: FestivalItem }) {
  const photo = PHOTOS[festival.name]
  if (!photo) return null
  return (
    <figure className="festival-photo" key={festival.name}>
      <img src={photoSrc(photo)} alt={photo.alt} />
      <figcaption>
        {photo.alt}
        <small>
          사진 {photo.link ? <a href={photo.link}>{photo.credit}</a> : photo.credit}
        </small>
      </figcaption>
    </figure>
  )
}
