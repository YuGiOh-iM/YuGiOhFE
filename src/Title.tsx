import title from './title.json'

/** 첫 화면 제목. '축제'는 전구 간판이고, 선물 상자가 열릴 때 깜박이며 켜진다. */
export const Title = () => (
  <h1 className="title">
    <span className="unseen">축제가 남긴 진짜 선물</span>
    <svg viewBox="-4 -136 474 296" aria-hidden="true">
      {title.lit.map((letter) => (
        <g key={letter} className="sign">
          <path d={letter} />
          <path className="bulbs" d={letter} />
        </g>
      ))}
      {title.above.map((letter) => (
        <path key={letter} d={letter} />
      ))}
      <g transform="translate(0 149)">
        {title.below.map((letter, i) => (
          <path key={i} d={letter} />
        ))}
      </g>
    </svg>
  </h1>
)
