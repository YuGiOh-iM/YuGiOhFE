/** 이름표에 붙이는 그림. 24칸 안에 선으로 그린다. */
const ICONS = {
  goal: 'M6 21V4M6 5h12l-3 4 3 4H6',
  budget: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M7.5 9l2 6L12 9.5l2.5 5.5 2-6M7 12h10',
  change: 'M4 8h14l-4-4M20 16H6l4 4',
  conclusion: 'M4 13l5 5L20 6',
  sales: 'M4 20V4M4 20h16M8 15l4-4 3 2 5-6',
}

/** 칸의 테두리에 걸치는 색 네모 이름표. 색은 칸이 정한 --tag를 쓴다. */
export const Tag = ({ icon, children }: { icon: keyof typeof ICONS; children: string }) => (
  <span className="plan-tag">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[icon]} />
    </svg>
    {children}
  </span>
)
