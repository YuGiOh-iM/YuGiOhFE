import { type CSSProperties, useEffect, useState } from 'react'
import boxUrl from './assets/gift-box.webp'
import lidUrl from './assets/gift-lid.webp'

/** 방이 금방 준비되어도 상자를 알아볼 만큼은 보여 준다. */
const LEAST = 700
/** 방이 늦어지면 상자부터 열어 목록을 쓰게 한다. 방은 다 되는 대로 뒤에서 나타난다. */
const MOST = 3500
/** 상자에서 튀어나오는 불빛: 가로·세로로 날아가는 거리, 크기, 늦게 나오는 정도 */
const SPARKS = Array.from({ length: 26 }, (_, i) => {
  const angle = -Math.PI / 2 + ((i / 25) * 2 - 1) * 1.25
  const far = 24 + ((i * 7) % 11) * 2.6
  return {
    '--x': `${(Math.cos(angle) * far).toFixed(1)}vmin`,
    '--y': `${(Math.sin(angle) * far).toFixed(1)}vmin`,
    '--size': `${8 + ((i * 5) % 7) * 2}px`,
    '--late': `${(((i * 3) % 8) * 0.03).toFixed(2)}s`,
  } as CSSProperties
})

/**
 * 처음 들어왔을 때 덮는 화면. 방을 불러오는 동안 선물 상자가 들썩이고, 다 되면 열리면서 방이 나타난다.
 * onOpen은 뚜껑이 열리기 시작할 때, onDone은 다 걷혔을 때 부른다.
 */
export function Welcome({ ready, onOpen, onDone }: { ready: boolean; onOpen: () => void; onDone: () => void }) {
  const [waited, setWaited] = useState(false)
  const [late, setLate] = useState(false)
  const [opening, setOpening] = useState(false)
  useEffect(() => {
    const least = setTimeout(() => setWaited(true), LEAST)
    const most = setTimeout(() => setLate(true), MOST)
    return () => {
      clearTimeout(least)
      clearTimeout(most)
    }
  }, [])
  useEffect(() => {
    if (!late && !(ready && waited)) return
    // 방의 첫 장면을 그리느라 멈칫한 뒤에 열어야 뚜껑이 끊기지 않는다.
    const timer = setTimeout(() => {
      setOpening(true)
      onOpen()
    }, 150)
    return () => clearTimeout(timer)
  }, [ready, waited, late])

  return (
    <div
      className={opening ? 'welcome opening' : 'welcome'}
      onAnimationEnd={(event) => event.animationName === 'welcome-away' && onDone()}
    >
      <div className="gift" aria-hidden="true">
        <div className="gift-shadow" />
        <img src={boxUrl} alt="" />
        <div className="gift-light" />
        {SPARKS.map((style, i) => (
          <i key={i} style={style} />
        ))}
        <img className="gift-lid" src={lidUrl} alt="" />
      </div>
      <p role="status">불러오는 중</p>
      <button type="button" onClick={onDone}>
        기다리지 않고 들어가기
      </button>
    </div>
  )
}
