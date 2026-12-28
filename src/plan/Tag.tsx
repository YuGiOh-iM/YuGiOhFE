/** 이름표에 붙이는 그림. 24칸 안에 선으로 그린다. */
const ICONS = {
  goal: 'M6 21V4M6 5h12l-3 4 3 4H6',
  budget: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M7.5 9l2 6L12 9.5l2.5 5.5 2-6M7 12h10',
  change: 'M4 8h14l-4-4M20 16H6l4 4',
  conclusion: 'M4 13l5 5L20 6',
  time: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3.5 2',
  shop: 'M5 9l-1 11h16L19 9zM8 9a4 4 0 0 1 8 0',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21a8 8 0 0 1 16 0',
  people: 'M8 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 8 5M16 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 16 5M2 20a6 6 0 0 1 12 0M16 14a6 6 0 0 1 6 6',
  talk: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',
  good: 'M7 11l4-8c2 0 3 1.5 2.5 3.5L13 9h6l-1.6 11H7M3 11h4v9H3z',
  bad: 'M7 13l4 8c2 0 3-1.5 2.5-3.5L13 15h6L17.4 4H7M3 4h4v9H3z',
  prep: 'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6',
  sales: 'M4 20V4M4 20h16M8 15l4-4 3 2 5-6',
}

export type TagIcon = keyof typeof ICONS

/** 칸의 테두리에 걸치는 색 네모 이름표. 색은 칸이 정한 --tag를 쓴다. */
export const Tag = ({ icon, children }: { icon: TagIcon; children: string }) => (
  <span className="plan-tag">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[icon]} />
    </svg>
    {children}
  </span>
)
