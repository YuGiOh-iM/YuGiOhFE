import { cutEnds, type Lift } from './scale'

/** 그림 밖으로 이어지는 구간이 있을 때만 화살표의 뜻을 덧붙인다. */
export const CutNote = ({ items }: { items: Lift[] }) => {
  const { low, high } = cutEnds(items)
  return low || high ? ' 끝이 화살표인 가로선은 그림 밖까지 이어집니다. 전체 범위는 옆의 숫자를 보세요.' : null
}
