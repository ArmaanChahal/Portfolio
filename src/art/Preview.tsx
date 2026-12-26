import { useId } from 'react'
import type { ProjectId } from '../data'
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const ink = '#89edc3',
  gold = '#edc38d',
  azure = '#98bfee',
  salmon = '#eaa59c'
const f = (x: number) => +x.toFixed(2)
export function Preview({ id }: { id: ProjectId }) {
  const uid = useId()
  return (
    <svg className="preview-art" viewBox="0 0 500 240" fill="none" aria-hidden="true">
      <defs>
        <pattern id={uid} width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" stroke="#779a8b35" strokeWidth=".75" />
        </pattern>
        <radialGradient id={uid + 'g'}>
          <stop stopColor={['clinic', 'compiler'].includes(id) ? azure : ink} stopOpacity=".1" />
          <stop offset="1" stopColor="#0c1212" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="500" height="240" fill={'url(#' + uid + ')'} />
      <rect width="500" height="240" fill={'url(#' + uid + 'g)'} />
      {id === 'equity' && (
        <>
          {seq(31).map((i) => (
            <path
              d={
                'M' +
                (88 + 5 * i) +
                ' ' +
                (182 + i * 0.8) +
                ' Q' +
                (101 + i * 3) +
                ' ' +
                (85 + i * 4) +
                ' ' +
                (415 - i * 2) +
                ' ' +
                (30 + i * 4.6)
              }
              key={i}
              stroke={ink}
              opacity={0.82 - i / 58}
              strokeWidth={i === 0 ? 2.5 : 0.9}
            />
          ))}
          <path d="M44 95H220V210M44 208H465" stroke="#9fb8aa8c" strokeDasharray="4 4" />
          <circle cx="220" cy="95" r="12" stroke={gold} />
          <circle cx="220" cy="95" r="5" fill={gold} />
          <g fontFamily="Georgia" fontStyle="italic" fontSize="18" fill="#ccdad3">
            <text x="42" y="36">
              E(r)
            </text>
            <text x="450" y="230">
              σ
            </text>
          </g>
        </>
      )}
      {id === 'ticks' && (
        <>
          {seq(48).map((i) => {
            const y =
              123 + 42 * Math.sin(i * 0.29) + 14 * Math.cos(i) + 22 * Math.sin(i * 0.52) - i * 0.64
            const c = Math.sin(i * 0.54) + Math.cos(i * 0.3) > 0 ? salmon : ink
            return (
              <g key={i} stroke={c} fill={c}>
                <path d={'M' + (42 + 8.8 * i) + ' ' + f(y - 20) + 'v40'} />
                <rect x={39 + 8.8 * i} y={f(y - 9)} width="5" height={f(11 + 9 * Math.sin(i))} />
                <rect
                  x={39 + 8.8 * i}
                  y={f(215 - 14 * (1 + Math.sin(i * 7)))}
                  width="5"
                  height={f(14 * (1 + Math.sin(i * 7)))}
                  opacity=".4"
                />
              </g>
            )
          })}
        </>
      )}
      {id === 'store' && (
        <>
          {seq(5).map((i) => {
            const t = i * 1.256637,
              x = 250 + 161 * Math.sin(t),
              y = 124 - 84 * Math.cos(t)
            return (
              <g key={i}>
                <path
                  d={'M250 124L' + f(x) + ' ' + f(y)}
                  stroke={i < 3 ? ink : '#7a8684'}
                  strokeDasharray="4 4"
                />
                <ellipse cx="250" cy="124" rx="161" ry="84" stroke="#6ac79d35" />
                {seq(4).map((k) => (
                  <path
                    key={k}
                    transform={'translate(' + f(x) + ' ' + f(y - k * 6 + 9) + ')'}
                    d="M-29 0 0 -13 29 0V6L0 19 -29 6ZM-29 0 0 13 29 0"
                    stroke={i < 3 ? ink : '#789d90'}
                    fill="#101e1b"
                  />
                ))}
              </g>
            )
          })}
          <circle cx="250" cy="124" r="7" fill={gold} />
        </>
      )}
      {id === 'clinic' && (
        <>
          {seq(34).map((i) => (
            <ellipse
              key={i}
              cx={190 + i * 3.6}
              cy="120"
              rx={f(24 + 34 * Math.sin((i / 33) * Math.PI))}
              ry={f(54 + 38 * Math.sin((i / 33) * Math.PI))}
              transform={'rotate(' + (i - 17) * 1.2 + ' 250 120)'}
              stroke={azure}
              strokeOpacity=".72"
            />
          ))}
          <path
            d="M42 119H175l12 -19 14 40 24 -81 25 112 20 -65 14 13H460"
            stroke={ink}
            strokeWidth="2.5"
          />
        </>
      )}
      {id === 'execution' && (
        <>
          {seq(33).map((i) => (
            <path
              key={i}
              d={'M62 35Q' + (80 + i * 9) + ' ' + (205 - i * 4.9) + ' 438 205'}
              stroke={i === 13 ? ink : gold}
              strokeOpacity=".75"
            />
          ))}
          <path
            d="M62 35h47v20h47v22h47v22h47v22h47v21h47v20h47v20h47v23"
            stroke={ink}
            strokeWidth="2"
          />
        </>
      )}
      {id === 'compiler' && (
        <>
          {seq(3).map((j) => (
            <g key={j} transform={'translate(' + (100 + j * 151) + ' 120)'}>
              {seq(8).map((i) => (
                <path
                  key={i}
                  transform={'translate(' + (i - 4) * 8 + ' 0)'}
                  d="M-26 -48 26 -72V48L-26 72Z"
                  fill="#111919"
                  stroke={[azure, ink, gold][j]}
                />
              ))}
              {j < 2 && <path d="M60 0H90" stroke={ink} strokeDasharray="3 3" />}
            </g>
          ))}
        </>
      )}
      {id === 'federated' && (
        <>
          {seq(12).map((i) => {
            const a = (Math.PI * i) / 6,
              x = f(250 + 184 * Math.cos(a)),
              y = f(120 + 88 * Math.sin(a))
            return (
              <g key={i}>
                <path d={'M250 120Q' + x + ' 120 ' + x + ' ' + y} stroke={ink} />
                <circle cx={x} cy={y} r="10" stroke={azure} fill="#142422" />
              </g>
            )
          })}
          <circle cx="250" cy="120" r="28" stroke={ink} fill="#1d3c32" />
          <circle cx="250" cy="120" r="18" stroke={ink} />
        </>
      )}
    </svg>
  )
}
