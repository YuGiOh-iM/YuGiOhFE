/** 매출 변화 막대를 읽는 법. 그래프에 쓴 모양을 그대로 옆에 그린다. */
export const ReadKey = () => (
  <ul className="read-key">
    <li data-mark="bar">막대는 매출이 달라진 비율(추정)</li>
    <li data-mark="unclear">연한 막대는 늘었는지 줄었는지 모르는 결과</li>
    <li data-mark="range">작은 숫자는 실제 값이 있을 법한 범위(90% 구간)</li>
  </ul>
)
