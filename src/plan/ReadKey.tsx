/** 점과 가로선 그래프를 읽는 법. 그래프에 쓴 모양을 그대로 옆에 그린다. */
export const ReadKey = () => (
  <ul className="read-key">
    <li data-mark="dot">점은 매출이 달라진 비율(추정)</li>
    <li data-mark="range">가로선은 실제 값이 있을 법한 범위(90% 구간)</li>
    <li data-mark="zero">가로선이 0%에 걸치면 늘었는지 줄었는지 모름</li>
  </ul>
)
