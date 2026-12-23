import { type Season, seasonOf } from '../map/season'
import autumn from './ornament-autumn.webp'
import spring from './ornament-spring.webp'
import summer from './ornament-summer.webp'
import winter from './ornament-winter.webp'

const IMAGES: Record<Season, string> = { spring, summer, autumn, winter }

/** 축제가 열린 계절의 트리 장식. 첫 화면 지도의 장식과 같은 색이다. */
export const Ornament = ({ date }: { date: string }) => (
  <img className="ornament" src={IMAGES[seasonOf(date)]} alt="" width={28} height={33} />
)
