import { memo, useId } from 'react'
import type { ProjectId } from '../data'
import { bars, portfolio, simulate } from '../lab/models'
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const mint = '#89edc3',
  gold = '#edc38d',
  blue = '#91bff0',
  coral = '#eaa096'
const round = (n: number) => +n.toFixed(1)
const at = (x: number, y: number) => round(x) + ',' + round(y)
const shift = (x: number, y: number) => 'translate(' + at(x, y) + ')'
const tau = 2 * Math.PI

// Map a sample of synthetic allocations into an oblique return / risk / allocation plot.
// Curves in each family share one asset weight.
function Equity() {
  function project(a: number, b: number, base = false) {
    const { vol, net } = portfolio([a, b, 1 - a - b], 10)
    return [65 + vol * 1380 - b * 100, 210 - b * 94 - (base ? 0 : (net - 0.04) * 1840)]
  }
  const line = (w: number, family: number, base = false) => {
    return (
      'M' +
      seq(23)
        .map((i) => {
          const t = (i / 22) * (1 - w)
          const [x, y] =
            family === 0
              ? project(t, w, base)
              : family === 1
                ? project(w, t, base)
                : project(t, 1 - w - t, base)
          return at(x, y)
        })
        .join(' ')
    )
  }
  const [x, y] = project(0.41, 0.19),
    [, ground] = project(0.41, 0.19, true)
  return (
    <>
      {seq(13).map((i) => (
        <path
          d={line(i / 13, 0, true) + line(i / 13, 1, true)}
          stroke="#66938055"
          strokeWidth=".7"
          key={i}
        />
      ))}
      {seq(30).map((i) => (
        <path
          key={i}
          d={line(i / 30, 0)}
          stroke={i % 5 ? mint : '#e2ffed'}
          strokeWidth={i % 5 ? 0.85 : 1.3}
          opacity={1 - i / 53}
        />
      ))}
      {seq(44).map((i) => (
        <path key={i} d={line(i / 44, 1)} stroke={blue} opacity={0.52} strokeWidth=".74" />
      ))}
      <path
        className="plot-stroke"
        d={line(0, 0) + line(0, 1) + line(0, 2)}
        stroke={mint}
        strokeWidth="1.9"
      />
      <path className="plot-stroke" d={line(0.19, 0)} stroke={gold} strokeWidth="1.65" />
      <path
        d={'M46 ' + round(y) + ' H' + round(x) + 'V' + round(ground)}
        stroke={gold}
        strokeWidth=".93"
        strokeDasharray="3 4"
      />
      <circle cx={x} cy={y} r="11" stroke={gold} strokeWidth="1" />
      <circle cx={x} cy={y} r="5" fill={gold} stroke="#102220" />
      <g fontFamily="Georgia,serif" fontStyle="italic" fill="#cee1d8" fontSize="18">
        <text x="40" y="42">
          E(r)
        </text>
        <text x="442" y="218">
          σ
        </text>
      </g>
      <path d="M49 50V213H433" stroke="#8ebaa970" strokeWidth=".9" />
    </>
  )
}

// Give a static reader a small sample of the lab model, avoiding a second large mesh.
export const FrontierStill = memo(function FrontierStill() {
  const line = (balanced: number) =>
    'M' +
    seq(22)
      .map((i) => {
        const growth = ((1 - balanced) * i) / 21
        const a = portfolio([1 - growth - balanced, balanced, growth], 10)
        return at(39 + (a.vol - 0.04) * 1830, 213 - (a.net - 0.03) * 2000)
      })
      .join(' ')
  return (
    <svg aria-hidden="true" className="preview-art" viewBox="0 0 500 240" fill="none">
      <path d="M36 14V214H474" stroke="#86af9f" />
      {seq(12).map((i) => (
        <path key={i} d={line(i / 12)} stroke={i % 2 ? blue : mint} strokeWidth="1.45" opacity=".8" />
      ))}
    </svg>
  )
})
// Used in the case study too. OHLC, volume and VWAP share exactly the same bars.
export function Candles({ rows, selected }: { rows: ReturnType<typeof bars>; selected?: number }) {
  const hi = Math.max(...rows.map((r) => r.high)),
    lo = Math.min(...rows.map((r) => r.low))
  const y = (price: number) => round(24 + (133 * (hi - price)) / Math.max(0.01, hi - lo))
  const peak = Math.max(...rows.map((r) => r.volume)),
    step = 420 / rows.length
  const x = (i: number) => round(40 + step * (i + 0.5))
  const w = Math.min(step * 0.63, 22)
  const line = rows.map((r, i) => at(x(i), y(r.vwap))).join(' ')
  return (
    <>
      <path d="M40 167H460M40 211H460" stroke="#77998870" strokeWidth=".75" />
      {rows.map((r, i) => {
        const color = r.open <= r.close ? mint : coral,
          vol = (r.volume / peak) * 36,
          active = selected === i
        return (
          <g key={i}>
            {active && (
              <rect
                x={x(i) - Math.max(3, step * 0.49)}
                y={10}
                width={Math.max(6, step * 0.98)}
                height={204}
                fill={gold + '27'}
              />
            )}
            <path
              d={'M' + at(x(i), y(r.high)) + 'V' + y(r.low)}
              stroke={color}
              strokeWidth={w < 2 ? 0.88 : 1.25}
            />
            <rect
              x={x(i) - w / 2}
              y={Math.min(y(r.open), y(r.close))}
              width={w}
              height={Math.max(1, Math.abs(y(r.close) - y(r.open)))}
              fill={color}
            />
            <rect
              x={x(i) - w / 2}
              y={211 - vol}
              width={w}
              height={vol}
              fill={active ? gold : color + '88'}
            />
          </g>
        )
      })}
      <path className="plot-stroke" d={'M' + line} stroke={gold} strokeWidth="1.6" />
      {selected !== undefined && (
        <g stroke={gold}>
          <path d={'M' + x(selected) + ' 15V212'} strokeWidth="1.2" strokeDasharray="3 4" />
          <circle cx={x(selected)} cy={y(rows[selected].vwap)} r="4" fill="#16211f" strokeWidth="2" />
        </g>
      )}
    </>
  )
}
function OrderFlow() {
  const result = simulate(4, 25, 60, 17, 48)
  const colors = [mint, blue, coral, gold]
  return (
    <>
      {result.map(({ remaining, name }, i) => {
        const pt = (j: number, y: number) => at(41 + j * 30 + i * 20, 205 - i * 15 - y * 126)
        const line = remaining.map((v, j) => pt(j, v)).join(' ')
        return (
          <g key={name} stroke={colors[i]}>
            <path d={'M' + pt(0, 0) + 'L' + line + 'Z'} fill={colors[i] + '0f'} strokeWidth=".54" />
            {remaining.map((v, j) => (
              <path key={j} d={'M' + pt(j, v) + ' L' + pt(j, 0)} strokeWidth=".88" opacity=".6" />
            ))}
            <path d={'M' + line} strokeWidth="2.3" className="plot-stroke" />
            {remaining.map((v, j) => (
              <circle
                key={j}
                cx={41 + j * 30 + i * 20}
                cy={205 - i * 15 - v * 126}
                r={j % 3 ? 1.4 : 2.9}
                fill="#102021"
              />
            ))}
          </g>
        )
      })}
    </>
  )
}
function Replicas() {
  const nodes = seq(5).map((i) => [
    250 + 171 * Math.sin((i * tau) / 5),
    126 - 83 * Math.cos((i * tau) / 5),
  ])
  return (
    <>
      <g stroke={mint}>
        {[72, 77, 83, 95].map((r, i) => (
          <ellipse
            key={i}
            cx={250}
            cy={126}
            rx={r * 2.06}
            ry={r}
            strokeDasharray={i % 2 ? '2 4' : ''}
            strokeWidth="1.1"
            opacity={i === 2 ? 0.72 : 0.42}
          />
        ))}
        {nodes.map(([x, y], i) => (
          <path
            key={i}
            d={'M250 126 L' + at(x, y)}
            stroke={i < 3 ? mint : '#51736d'}
            strokeWidth="1.25"
            strokeDasharray={i < 3 ? '' : '3 4'}
          />
        ))}
        {nodes.slice(0, 3).map(([x, y], i) => (
          <path
            key={i}
            className="flow-wire"
            d={'M250 126 L' + at(x, y)}
            stroke={gold}
            strokeWidth="3.7"
            strokeDasharray="5 95"
            pathLength={100}
          />
        ))}
      </g>
      {nodes.map(([x, y], i) => {
        const hue = i === 0 ? gold : i < 3 ? mint : '#7e9c9b'
        return (
          <g transform={shift(x, y)} key={i} stroke={hue} strokeWidth="1.2">
            {seq(4).map((k) => (
              <g transform={shift(0, 12 - k * 7.8)} key={k}>
                <path d="M-37 0 0 -16 37 0V6L0 22 -37 6Z" fill="#101c1b" />
                <path d="M-37 0 0 16 37 0 0 -16Z" fill={hue + '22'} />
                <path d="M-32 5l3 1.3m1.5 .6 2.5 1.1m33 6 20 -8" />
              </g>
            ))}
            <text x="0" y="-7" textAnchor="middle" fontSize="13" stroke="none" fill={hue}>
              N{i + 1}
            </text>
          </g>
        )
      })}
      <circle cx="250" cy="126" r="11" stroke={gold} fill="#28251f" />
      <circle cx="250" cy="126" r="4" fill={gold} />
    </>
  )
}
// An abstract cross-section, built from nested lobes. No clinical imagery is used.
function Slice() {
  const loop = (j: number) => {
    const r = j / 21
    return (
      'M' +
      seq(114)
        .map((i) => {
          const a = (tau * i) / 114
          const s =
            1 + 0.06 * Math.sin(9 * a + r * 2) + 0.03 * Math.sin(17 * a - r * 7) - 0.09 * Math.cos(4 * a)
          return at(52 * s * r * Math.cos(a), 64 * s * r * Math.sin(a))
        })
        .join(' ') +
      'Z'
    )
  }
  return (
    <g strokeWidth="1">
      {seq(5).map((i) => (
        <g key={i} transform={'translate(' + (103 + i * 42) + ' 128) skewY(-21)'}>
          <rect
            x="-62"
            y="-83"
            width="124"
            height="166"
            stroke={blue}
            fill="#0d171c"
            fillOpacity=".86"
          />
          {seq(22).map((k) => (
            <path
              key={k}
              d={loop(k)}
              fill="none"
              stroke={k % 4 === 0 ? mint : blue}
              strokeWidth={k % 4 ? 0.6 : 1.2}
              opacity=".8"
            />
          ))}
          <path d="M-62 0H62M0 -83V83" stroke={gold} strokeDasharray="3 3" />
          <rect
            x="-38"
            y="-23"
            width="23"
            height="23"
            stroke={gold}
            fill={gold + '2f'}
            strokeWidth="1.5"
          />
        </g>
      ))}
      {seq(3).map((i) => (
        <g key={i}>
          <path
            d={'M256 112L' + (379 + i * 17) + ' 67M256 135L' + (379 + i * 17) + ' 156'}
            stroke={gold}
            opacity=".6"
            strokeDasharray="4 4"
          />
          <g transform={'translate(' + (376 + i * 20) + ' 112) skewY(-21)'} stroke={mint} fill="#112a25">
            <rect x="-33" y="-49" width="66" height="98" />
            {seq(7).map((k) => (
              <path
                key={k}
                d={'M' + (-31 + k * 10) + ' -49v98M-33 ' + (-39 + k * 13) + 'h66'}
                strokeOpacity=".5"
              />
            ))}
            <rect x="-11" y="-13" width="20" height="26" stroke={gold} fill={gold + '76'} />
          </g>
        </g>
      ))}
    </g>
  )
}
function Silicon() {
  return (
    <g transform="translate(250 123)" strokeWidth="1.05">
      {[-1, 1].map((side) => (
        <g key={side} transform={'scale(' + side + ',1)'}>
          {seq(23).map((i) => {
            const y = (i - 11) * 6.2,
              o = (i % 4) * 15
            const d =
              'M85 ' +
              y +
              'h' +
              (24 + o) +
              'l' +
              (13 + Math.abs(y) / 3) +
              ' ' +
              round(y * 0.38) +
              'h' +
              (40 - o * 0.4)
            return (
              <g key={i} stroke={i % 6 === 0 ? gold : blue}>
                <path d={d} opacity=".63" />
                <circle
                  r="1.8"
                  fill="#091716"
                  cx={85 + 24 + o + 13 + Math.abs(y) / 3 + 40 - o * 0.4}
                  cy={y * 1.38}
                />
                {i % 4 === 2 && (
                  <path
                    d={d}
                    pathLength={100}
                    strokeDasharray="9 91"
                    strokeWidth="2.8"
                    className="flow-wire"
                  />
                )}
              </g>
            )
          })}
        </g>
      ))}
      <g transform="rotate(-8)">
        {seq(5).map((i) => (
          <rect
            key={i}
            x={-85 + i * 5}
            y={-85 + i * 5}
            width={170 - i * 10}
            height={170 - i * 10}
            stroke={mint}
            strokeWidth={i === 0 ? 2 : 0.9}
            fill={i % 2 ? '#17322c' : '#0b1919'}
          />
        ))}
        {seq(4).map((i) => (
          <g key={i} transform={'rotate(' + 90 * i + ')'}>
            {seq(24).map((j) => (
              <path key={j} d={'M' + (-75 + j * 6.5) + ' -73v-18'} stroke={j % 3 ? mint : gold} />
            ))}
            {seq(8).map((j) => (
              <path
                key={j}
                d={'M' + (-57 + j * 7) + ' -58v22h5v-22Z'}
                stroke={i % 2 ? blue : mint}
                fill="#182c2b"
              />
            ))}
            <path d="M5 -58h18v21H5ZM27 -58h5v21h-5Z" stroke={gold} />
          </g>
        ))}
        <rect x="-28" y="-28" width="56" height="56" stroke={gold} />
        {seq(6).map((i) => (
          <path
            key={i}
            d={'M-23 ' + (-22 + 9 * i) + 'h46M' + (-23 + i * 9.2) + ' -22v44'}
            stroke={gold + 'aa'}
          />
        ))}
      </g>
    </g>
  )
}
function Globe({ r, hue }: { r: number; hue: string }) {
  return (
    <g transform="rotate(-26)" stroke={hue} strokeWidth=".8">
      <circle r={r} fill="#0d201f" />
      {seq(6).map((i) => (
        <ellipse key={i} ry={r} rx={(r * i) / 6} opacity=".7" />
      ))}
      {seq(11).map((i) => (
        <ellipse
          key={i}
          cy={(r * (i - 5)) / 6}
          ry={r * 0.09}
          rx={r * Math.sqrt(1 - ((i - 5) / 6) ** 2)}
          opacity=".7"
        />
      ))}
    </g>
  )
}
function Federated() {
  return (
    <>
      {seq(3).map((i) => (
        <ellipse
          key={i}
          cx="250"
          cy="120"
          rx={203 - i * 21}
          ry={107 - i * 12}
          stroke="#6cb79772"
          strokeDasharray="1 5"
        />
      ))}
      {seq(8).map((i) => {
        const a = (tau * (i + 0.5)) / 8,
          x = 250 + 181 * Math.cos(a),
          y = 120 + 89 * Math.sin(a)
        const d = 'M' + at(x, y) + ' Q' + at(x, 120) + ' 250 120'
        return (
          <g key={i}>
            <path d={d} stroke={blue} opacity=".71" />
            <path
              d={d}
              pathLength={100}
              stroke={gold}
              strokeWidth="3"
              strokeDasharray="4 96"
              className="flow-wire"
              style={{ animationDelay: -i * 0.22 + 's' }}
            />
            <path
              d={'M250 120 Q250 ' + y + ' ' + at(x, y)}
              stroke={mint}
              strokeDasharray="3 3"
              strokeWidth="1.1"
            />
            <g transform={shift(x, y)}>
              <Globe r={i % 2 ? 19 : 14} hue={blue} />
            </g>
          </g>
        )
      })}
      <g transform="translate(250 120)">
        <Globe r={52} hue={mint} />
        <circle r="61" stroke={gold} strokeDasharray=".8 5.6" strokeWidth="5" />
      </g>
    </>
  )
}
const Tape = () => <Candles rows={bars(15)} selected={39} />
const scenes = {
  equity: Equity,
  ticks: Tape,
  store: Replicas,
  clinic: Slice,
  execution: OrderFlow,
  compiler: Silicon,
  federated: Federated,
}
export const Preview = memo(function Preview({ id }: { id: ProjectId }) {
  const uid = useId()
  const Scene = scenes[id]
  return (
    <svg className="preview-art" viewBox="0 0 500 240" fill="none" aria-hidden="true">
      <defs>
        <pattern id={uid} width="25" height="25" patternUnits="userSpaceOnUse">
          <path d="M25 0H0V25" stroke="#779a8b32" strokeWidth=".7" />
          <path d="M0 2V0H2" stroke="#92bdad62" strokeWidth="1.7" />
        </pattern>
      </defs>
      <rect width="500" height="240" fill={'url(#' + uid + ')'} />
      <Scene />
      {['equity', 'ticks', 'execution'].includes(id) && (
        <text x="37" y="233" fontSize="12" fill="#adbfbb" fontFamily="var(--mono)">
          Synthetic data
        </text>
      )}
      <path d="M1 13V1H13M487 1H499V13M1 227V239H13M487 239H499V227" stroke="#819a90" strokeWidth="1" />
    </svg>
  )
})

// A small key in the index, drawn for its 54 pixel size rather than shrinking the plot.
export const ProjectMark = memo(function ProjectMark({ id }: { id: ProjectId }) {
  const paths: Record<ProjectId, string> = {
    equity: seq(8)
      .map((k) => 'M' + (8 + k * 3) + ' 38 Q' + (4 + k * 2) + ' ' + (17 + k * 2) + ' 49 ' + (5 + k * 3))
      .join(''),
    ticks: 'M5 23V35 M12 19V29 M19 6V24 M26 12V28 M33 19V35 M40 5V27 M47 3V16',
    store:
      'M27 3l11 5 -11 5 -11 -5ZM10 17l8.5 4 -8.5 4 -8.5 -4ZM44 17l8.5 4 -8.5 4 -8.5 -4ZM17 30l9 4 -9 4 -9 -4ZM37 30l9 4 -9 4 -9 -4ZM12 16l7 -5M35 11l7 5M12 26l2 4M42 26l-2 4',
    clinic: seq(11)
      .map((i) => 'M' + (4 + i * 3) + ' 22a9 15 0 1 1 18 0a9 15 0 1 1 -18 0')
      .join(''),
    execution:
      seq(8)
        .map((k) => 'M5 6Q' + (7 + k * 5) + ' ' + (37 - k) + ' 49 37')
        .join('') + 'M5 6H16V14H27V22H38V30H49V37',
    compiler:
      'M14 8H40V34H14ZM19 13H35V29H19Z' +
      seq(5)
        .map((i) => 'M' + (17 + i * 5) + ' 3v5m0 26v5M9 ' + (11 + i * 5) + 'h5m26 0h5')
        .join(''),
    federated:
      seq(8)
        .map(
          (i) =>
            'M27 21L' +
            at(27 + 18 * Math.cos((i * tau) / 8), 21 + 15 * Math.sin((i * tau) / 8)) +
            'a2.5 2.5 0 1 1 .01 0',
        )
        .join('') + 'M35 21a8 8 0 1 1-16 0a8 8 0 1 1 16 0',
  }
  return (
    <svg viewBox="0 0 54 42" className="index-mark" aria-hidden="true" fill="none">
      <path
        d={paths[id]}
        stroke={['compiler', 'clinic', 'federated'].includes(id) ? blue : mint}
        strokeWidth="1.15"
      />
      {id === 'ticks' &&
        [26, 21, 12, 16, 24, 11, 7].map((y, i) => (
          <path
            key={i}
            d={'M' + (5 + i * 7) + ' ' + y + 'v6'}
            stroke={i === 3 || i === 4 ? coral : mint}
            strokeWidth="4.2"
          />
        ))}
      {id !== 'ticks' && (
        <circle cx={id === 'equity' ? 21 : 27} cy={id === 'equity' ? 17 : 21} r="2.45" fill={gold} />
      )}
    </svg>
  )
})
