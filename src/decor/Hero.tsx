import type { ReactNode } from 'react'

/** 안쪽 화면의 머리. 눈밭에 선 트리 옆에 그 화면의 답을 크게 둔다. */
export const Hero = ({ children }: { children: ReactNode }) => (
  <div className="hero">
    <div className="hero-snow" aria-hidden="true" />
    <div className="hero-tree" aria-hidden="true" />
    {children}
  </div>
)
