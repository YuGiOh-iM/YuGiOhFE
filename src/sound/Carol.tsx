import { useEffect, useRef, useState } from 'react'
import carolUrl from './carol.mp3'

const KEY = 'carol'
const LOUD = 0.35

/** 배경 캐럴을 켜고 끄는 단추. 끈 것을 기억해서 다음에 열 때도 끈 채로 둔다. */
export function Carol() {
  const [on, setOn] = useState(() => localStorage.getItem(KEY) !== 'off')
  const audio = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    const sound = audio.current!
    if (!on) return sound.pause()
    sound.volume = LOUD
    // 브라우저는 사람이 화면을 한 번 누르기 전에는 소리를 막는다. 막히면 처음 누를 때 켠다.
    const start = () =>
      sound.play().then(stop, () => {
        /* 다음에 누를 때 다시 켠다 */
      })
    const events = ['pointerup', 'keydown'] as const
    const stop = () => events.forEach((name) => removeEventListener(name, start))
    events.forEach((name) => addEventListener(name, start))
    void start()
    return stop
  }, [on])
  // 다른 탭으로 가면 멈추고, 돌아오면 이어서 튼다.
  useEffect(() => {
    const follow = () => {
      if (document.hidden) audio.current?.pause()
      else if (on) audio.current?.play().catch(() => {})
    }
    document.addEventListener('visibilitychange', follow)
    return () => document.removeEventListener('visibilitychange', follow)
  }, [on])

  const toggle = () => {
    localStorage.setItem(KEY, on ? 'off' : 'on')
    setOn(!on)
  }
  return (
    <>
      <button type="button" className="carol" aria-pressed={on} aria-label="배경 캐럴" title={on ? '캐럴 끄기' : '캐럴 켜기'} onClick={toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 17V5l10-2v12" />
          <circle cx="6.5" cy="17" r="2.5" />
          <circle cx="16.5" cy="15" r="2.5" />
          {!on && <path className="off" d="M3 3l18 18" />}
        </svg>
      </button>
      <audio ref={audio} src={carolUrl} loop preload="none" />
    </>
  )
}
