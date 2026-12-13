import { useId } from 'react'

// The base illustration stays visible while small highlights travel along its paths.
function Signal({ d }: { d: string }) {
  return (
    <g fill="none">
      <path d={d} stroke="#8c472d" strokeDasharray="2 5" />
      <path className="signal" d={d} pathLength="100" stroke="#ffaf78" strokeWidth="2" strokeDasharray="9 91" />
    </g>
  )
}

function AskDemo() {
  return (
    <>
      <Signal d="M92 25 C136 25 120 58 165 58 M100 58H165 M92 89 C136 89 120 58 165 58" />
      <Signal d="M218 58H281" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${12 + i * 18} ${24 - i * 3}) rotate(${(i - 1) * 11} 28 34)`}>
          <path
            d="M0 5Q0 0 5 0H43L56 13V65Q56 70 51 70H5Q0 70 0 65Z"
            fill={i === 2 ? '#351d13' : '#100e0d'}
            stroke={i === 2 ? '#ffa579' : '#884d32'}
          />
          <path d="M43 0V13H56M10 30H45M10 39H39M10 48H44M10 57H28" stroke="#d8875b" fill="none" />
          <circle cx="14" cy="15" r="5" fill="#ff8956" />
        </g>
      ))}
      <g transform="translate(192 58)">
        <circle r="33" fill="#1e0e07" stroke="#974a26" strokeDasharray="1 5" className="spin" />
        <circle r="25" fill="#37190e" stroke="#ff845e" />
        <g className="breathe">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M0 -16V16" stroke="#ff9867" strokeWidth="2.5" transform={`rotate(${i * 22.5})`} />
          ))}
        </g>
      </g>
      <rect x="345" y="5" width="147" height="32" rx="16" fill="#2b1a13" stroke="#72432e" />
      <text x="418" y="26" textAnchor="middle">
        Who is Yash?
      </text>
      <path
        d="M283 44H475Q491 44 491 60V87Q491 103 475 103H279Q263 103 263 87V73L252 60H263Q263 44 283 44Z"
        fill="#151311"
        stroke="#704632"
      />
      <text x="279" y="69">
        A full-stack engineer
      </text>
      <text x="279" y="90">
        based in Ahmedabad.
      </text>
      <g transform="translate(463 75)" className="citation">
        <circle r="13" fill="#482514" />
        <path
          d="M-7 -5Q-4 -6 0 -4Q4 -6 7 -5V5Q4 4 0 6Q-4 4 -7 5ZM0 -4V6"
          fill="none"
          stroke="#ffae83"
          strokeWidth="1.5"
        />
      </g>
    </>
  )
}

function CourtDemo() {
  return (
    <>
      <g transform="translate(9 53) skewY(-17) scale(1 .63)">
        <rect y="6" width="154" height="84" rx="3" fill="#442113" stroke="#a95730" />
        <rect width="154" height="84" rx="3" fill="#20140e" stroke="#ef9a6b" />
        <path d="M51 0H103V84H51Z" fill="#502716" />
        <path d="M51 0V84M103 0V84M0 42H51M103 42H154" stroke="#e18b60" fill="none" />
        <path d="M77 0V84L72 82V-2Z" fill="#100703" opacity=".8" />
      </g>
      <path d="M86 29V9M86 82V62" stroke="#ffaf87" strokeWidth="3" />
      <path d="M86 11V65" stroke="#ffe0bd" strokeWidth="1.8" />
      <g className="ball">
        <ellipse cy="28" rx="7" ry="3" fill="#070403" opacity=".8" />
        <circle r="6" fill="#ffb477" stroke="#ffdcaa" />
        <path d="M-4 -4Q1 0 -4 4M4 -4Q-1 0 4 4" stroke="#ae5228" fill="none" />
      </g>
      {[-1, 0, 1].map((i) => (
        <g key={i}>
          <Signal d={`M198 ${57 + 33 * i}C243 ${57 + 33 * i} 232 57 273 57`} />
          <path
            transform={`translate(181 ${48 + i * 33}) rotate(-12)`}
            d="M0 0V19L5 14L10 22L14 20L9 12H17Z"
            fill={i === 0 ? '#ffc69b' : '#9a583a'}
          />
        </g>
      ))}
      <rect x="275" y="15" width="215" height="84" rx="11" fill="#17120f" stroke="#85482d" />
      <path d="M430 16V98" stroke="#875338" strokeDasharray="3 4" />
      <text x="292" y="44" className="muted">
        500 attempts
      </text>
      <text x="292" y="76" className="display">
        1 booking
      </text>
      <circle cx="460" cy="57" r="18" fill="#ff9364" className="breathe" />
      <path d="M451 57L457 63L469 50" fill="none" stroke="#1b1009" strokeWidth="3" />
    </>
  )
}

function Bee({ x, flip = false }: { x: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} 49) scale(${flip ? -1 : 1} 1)`}>
      <g className="hover-bee" stroke="#ffbc78" strokeWidth="1.7">
        <g className="wings" fill="#3c2c20">
          <ellipse cx="-8" cy="-19" rx="9" ry="15" transform="rotate(-32 -8 -19)" />
          <ellipse cx="6" cy="-19" rx="8" ry="14" transform="rotate(25 6 -19)" />
        </g>
        <path d="M-19 -3L-30 1L-19 4M10 -12Q11 -20 17 -22M16 -10Q19 -18 25 -17" fill="none" />
        <ellipse rx="23" ry="16" fill="#ff9a4f" />
        <path d="M-13 -12Q-20 1 -13 12M-2 -15Q-10 1 -2 15" fill="none" stroke="#32170a" strokeWidth="6" />
        <g fill="#22150c" stroke="none">
          <circle cx="9" cy="-3" r="2.3" />
          <circle cx="18" cy="-3" r="2.3" />
        </g>
        <path d="M10 4Q13 8 17 4" fill="none" stroke="#301508" />
      </g>
    </g>
  )
}

function HiveDemo() {
  return (
    <>
      <Signal d="M90 53C126 -2 159 106 198 52" />
      <Signal d="M302 52C341 106 374 -2 410 53" />
      <Bee x={58} />
      <Bee x={442} flip />
      <text x="58" y="96" textAnchor="middle">
        Claude
      </text>
      <text x="442" y="96" textAnchor="middle">
        Codex
      </text>
      <g transform="translate(250 56)">
        {[
          [0, 0],
          [-34, 0],
          [34, 0],
          [-17, -29],
          [17, -29],
          [-17, 29],
          [17, 29],
        ].map(([x, y], i) => (
          <path
            key={i}
            transform={`translate(${x} ${y})`}
            d="M0 -18L15.6 -9V9L0 18L-15.6 9V-9Z"
            stroke={i ? '#cf6d39' : '#ffd19b'}
            fill={i ? '#2b160a' : '#ffae65'}
          />
        ))}
        <path d="M-8 -5H8M-8 0H8M-8 5H1" stroke="#461904" strokeWidth="2.5" />
        <path d="M-40 0L-36 4L-28 -4M28 0L32 4L40 -4" stroke="#ffd19b" strokeWidth="2" fill="none" />
      </g>
    </>
  )
}

const demos = {
  'portfolio-rag': { title: 'The portfolio finds a source and answers a question about Yash.', Drawing: AskDemo },
  nsk: { title: '500 competing requests for one court slot result in one booking.', Drawing: CourtDemo },
  hivenote: { title: 'Claude and Codex share a note through HiveNote.', Drawing: HiveDemo },
}

export function ProjectDemo({ projectId }: { projectId: string }) {
  const titleId = useId()
  const demo = demos[projectId as keyof typeof demos]
  if (!demo) return null
  return (
    <svg className="project-demo" viewBox="0 0 500 112" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{demo.title}</title>
      <demo.Drawing />
    </svg>
  )
}
