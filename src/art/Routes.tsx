import { useState } from 'react'

const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const at = (step: number, y: number) => 10 + step * 30 + ',' + (81 - y * 11)
type Direction = 1 | -1
export function positions(steps: Direction[]) {
  const result = [0]
  for (const step of steps) result.push(result.at(-1)! + step)
  return result
}
function Lattice({ steps }: { steps: Direction[] }) {
  const walk = positions(steps)
  return (
    <svg viewBox="0 0 203 162" fill="none" aria-hidden="true">
      {seq(7).map((i) => (
        <g key={i}>
          {seq(i + 1).map((j) => {
            const y = 2 * j - i
            return (
              <g key={j}>
                {i < 6 && (
                  <path
                    d={'M' + at(i + 1, y + 1) + 'L' + at(i, y) + 'L' + at(i + 1, y - 1)}
                    stroke="#476761"
                    strokeWidth=".9"
                  />
                )}
                <circle
                  cx={10 + i * 30}
                  cy={81 - y * 11}
                  r="2.4"
                  fill={y === 0 ? '#ffe0ab' : '#6ba18b'}
                />
              </g>
            )
          })}
        </g>
      ))}
      <path d="M10 81H190" stroke="#e3c58f85" strokeDasharray="2 4" strokeWidth="1" />
      {walk.slice(1).map((y, i) => (
        <path
          key={i}
          d={'M' + at(i, walk[i]) + 'L' + at(i + 1, y)}
          className="walk-edge"
          stroke="#a1fcd3"
          strokeWidth="2.2"
        />
      ))}
      {walk.map((y, i) => (
        <circle
          key={i}
          cx={10 + i * 30}
          cy={81 - y * 11}
          r="4"
          fill="#10221c"
          stroke={i === steps.length ? '#ffdfa7' : '#a1fcd3'}
        />
      ))}
    </svg>
  )
}
export function WalkStudy() {
  const [steps, choose] = useState<Direction[]>([])
  const [start, begin] = useState(0)
  const walk = positions(steps)
  const nodes = seq(5).map((i) => [
    80 + 58 * Math.sin((i * 2 * Math.PI) / 5),
    80 - 58 * Math.cos((i * 2 * Math.PI) / 5),
  ])
  const net = walk.at(-1)!
  const current = (start + net + 10) % 5
  const done = steps.length === 6
  function step(d: Direction) {
    if (!done) choose([...steps, d])
  }
  return (
    <div className="walk-study">
      <div className="walk-figures">
        <div className="walk-ring" role="group" aria-label="Choose a starting server">
          <svg viewBox="0 0 160 160" aria-hidden="true" fill="none">
            {[50, 58, 64].map((r) => (
              <circle
                key={r}
                cx="80"
                cy="80"
                r={r}
                stroke="#619580"
                strokeDasharray={r === 58 ? '' : '1.5 4'}
                strokeWidth="1.2"
              />
            ))}
            {steps.map((step, i) => {
              const a = (walk[i] + start + 10) % 5,
                b = (walk[i + 1] + start + 10) % 5
              return (
                <path
                  key={i}
                  d={
                    'M' +
                    nodes[a].join(',') +
                    'A58 58 0 0 ' +
                    (step === 1 ? 1 : 0) +
                    ' ' +
                    nodes[b].join(',')
                  }
                  stroke={step === 1 ? '#9bffda' : '#e3c58f'}
                  opacity={0.52 + ((i + 1) / steps.length) * 0.47}
                  strokeWidth="3"
                  className="walk-edge"
                />
              )
            })}
          </svg>
          {nodes.map(([x, y], i) => (
            <button
              key={i}
              aria-label={'Start at server ' + (i + 1)}
              aria-pressed={i === start}
              className={current === i ? 'here' : ''}
              onClick={() => {
                begin(i)
                choose([])
              }}
              style={{ left: x / 1.6 + '%', top: y / 1.6 + '%' }}
            >
              {i + 1}
            </button>
          ))}
          <span>{steps.length} / 6</span>
        </div>
        <Lattice steps={steps} />
      </div>
      <small aria-live="polite">
        {done ? (current === start ? 'Back at the start. ' : 'Finished away from the start. ') : ''}
        {steps.length
          ? 'Route · ' + walk.map((y) => 'N' + (1 + ((start + y + 10) % 5))).join(' → ')
          : 'Choose a starting server and try six moves.'}
      </small>
      <div className="walk-controls">
        <button disabled={done} onClick={() => step(1)}>
          Clockwise
        </button>
        <button disabled={done} onClick={() => step(-1)}>
          Counterclockwise
        </button>
        <button disabled={!steps.length} onClick={() => choose([])}>
          Reset
        </button>
      </div>
    </div>
  )
}

// Six steps on a five-node cycle yield 2^6 possible sequences per starting node.
// The drawing represents choices, not a count of successful returns.
export function WalkSketch() {
  return (
    <svg className="route-sketch" aria-hidden="true" viewBox="0 0 435 86" fill="none">
      {seq(6).map((k) => (
        <path
          key={k}
          d={seq(k + 1)
            .map((j) => 'M' + (6 + 69 * k) + ',' + (43 - (2 * j - k) * 6.5) + 'l69 -6.5m-69 6.5l69 6.5')
            .join('')}
          stroke="#7bdbb8"
          strokeOpacity={0.95 - k * 0.13}
          strokeWidth="1.1"
        />
      ))}
      <path
        d="M6 43L75 36.5L144 43L213 49.5L282 43L351 36.5L420 43"
        stroke="var(--gold)"
        strokeWidth="1.7"
      />
      {seq(7).map((k) => (
        <g key={k}>
          {seq(k + 1).map((j) => (
            <circle
              key={j}
              cx={6 + 69 * k}
              cy={43 - (2 * j - k) * 6.5}
              r="2.65"
              fill={2 * j - k === 0 ? '#e3c58f' : '#9fdfca'}
            />
          ))}
        </g>
      ))}
    </svg>
  )
}

export function Filaments({ types }: { types: ('project' | 'experience' | 'course')[] }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 200"
      className="filaments"
      fill="none"
      preserveAspectRatio="none"
    >
      {types.map((type, i) => {
        const y = (200 * (i + 0.5)) / types.length
        const ink = type === 'experience' ? '#dfc184' : type === 'course' ? '#91bff0' : '#8dedc5'
        const d = (u: number) => 'M4 100 C75 ' + (100 + u) + ' 85 ' + (y - u) + ' 156 ' + y
        const count = types.length > 2 ? 4 : 9
        return (
          <g key={i}>
            {seq(count * 2 + 1).map((j) => (
              <path
                key={j}
                d={d((j - count) * (types.length > 2 ? 3 : 8))}
                stroke={ink}
                strokeOpacity={j === count ? 0.85 : 0.32}
                strokeWidth=".9"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path
              d={d(0)}
              stroke={ink}
              strokeWidth="3"
              pathLength={100}
              strokeDasharray="3 97"
              className="flow-wire"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={'M156 ' + y + 'h.1'}
              strokeLinecap="round"
              strokeWidth="6"
              stroke={ink}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )
      })}
      <path
        d="M4 100h.1"
        stroke="#93e9c3"
        strokeWidth="6"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
