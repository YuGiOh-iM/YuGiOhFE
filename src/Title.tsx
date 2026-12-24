import title from './title.json'

/** 첫 화면 제목. '축제'는 전구 간판으로 켜 두었다가, 문장처럼 한 번 꺼졌다가 다시 켜진다. */
export const Title = () => (
  <h1 className="title">
    <span className="unseen">축제가 없었다면, 이만큼 팔렸을까요?</span>
    <svg viewBox="-4 -136 740 256" aria-hidden="true">
      {title.lit.map((letter) => (
        <g key={letter} className="sign">
          <path d={letter} />
          <path className="bulbs" d={letter} />
        </g>
      ))}
      {title.above.map((letter) => (
        <path key={letter} d={letter} />
      ))}
      <g transform="translate(0 106)">
        {title.below.map((letter, i) => (
          <path key={i} d={letter} />
        ))}
      </g>
    </svg>
  </h1>
)
