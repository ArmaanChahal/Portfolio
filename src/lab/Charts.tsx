import { useMemo, type PointerEvent } from 'react'
import { type Allocation, type Cluster, type Operation, type bars, type simulate, pick } from './models'
import { Candles } from '../art/Preview'

export const color = ['#8dedc5', '#e2c38d', '#86b6ef', '#ec9b92']
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
function position(event: PointerEvent<SVGSVGElement>) {
  const matrix = event.currentTarget.getScreenCTM()
  return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : null
}
function drag(update: (p: DOMPoint) => void) {
  function trace(event: PointerEvent<SVGSVGElement>) {
    const p = position(event)
    if (p) update(p)
  }
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      trace(e)
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) trace(e)
    },
  }
}

const corners = [
  [16, 132],
  [84, 14],
  [152, 132],
]
const coords = ({ weights: w }: Allocation) => [16 * w[0] + 84 * w[1] + 152 * w[2], 132 - 118 * w[1]]
const asPoint = ([x, y]: number[]) => x.toFixed(1) + ',' + y.toFixed(1)
const side = (i: number, j: number, t: number) =>
  corners[i].map((a, k) => a * t + corners[j][k] * (1 - t))
const parallel = (i: number, t: number) =>
  'M' + asPoint(side(i, (i + 1) % 3, t)) + 'L' + asPoint(side(i, (i + 2) % 3, t))

export function AllocationMap({
  edge,
  set,
  best,
  change,
}: {
  edge: Allocation[]
  set: Allocation[]
  best: Allocation
  change: (risk: number) => void
}) {
  // Each entry on the risk slider maps to an attainable portfolio on the same frontier.
  const grid = useMemo(() => {
    const candidates = seq(101).map((r) => coords(pick(edge, r)))
    const dots = set.map((a) => 'M' + asPoint(coords(a)) + 'h.1').join('')
    return { candidates, dots }
  }, [edge, set])
  const [x, y] = coords(best)
  return (
    <svg
      className="weight-map"
      viewBox="0 0 168 148"
      fill="none"
      role="img"
      aria-label={
        'Allocation triangle. Defensive at left, balanced at the top and growth at right. Selected weights ' +
        best.weights.map((w) => (100 * w).toFixed(1) + '%').join(', ')
      }
      {...drag((p) => {
        let dist = Infinity,
          closest = 0
        grid.candidates.forEach(([a, b], i) => {
          const next = (p.x - a) ** 2 + (p.y - b) ** 2
          if (next < dist) {
            dist = next
            closest = i
          }
        })
        change(closest)
      })}
    >
      <path d="M16 132L84 14L152 132Z" stroke="#688b83" strokeWidth="1.1" />
      {corners.map(([cx, cy], i) => (
        <g key={i}>
          <path
            d={seq(9)
              .map((k) => parallel(i, (k + 1) / 10))
              .join('')}
            stroke={color[i]}
            strokeWidth=".5"
            opacity=".31"
          />
          <circle cx={cx} cy={cy} r="4" fill={color[i]} />
        </g>
      ))}
      <path d={grid.dots} stroke="#80efc987" strokeLinecap="round" strokeWidth="1.27" />
      {best.weights.map((w, i) => (
        <path key={i} d={parallel(i, w)} strokeWidth="1.35" stroke={color[i]} />
      ))}
      <path d={'M' + grid.candidates.map(asPoint).join(' ')} stroke="#f6f3df" strokeWidth="1.6" />
      <circle cx={x} cy={y} r="7" stroke={color[1]} strokeWidth="1" fill="#0d171699" />
      <circle cx={x} cy={y} r="3.15" fill={color[1]} />
    </svg>
  )
}

export function TapeChart({
  rows,
  back,
  change,
}: {
  rows: ReturnType<typeof bars>
  back: number
  change: (index: number) => void
}) {
  const last = rows[rows.length - 1 - back]
  const text =
    'Selected bar · Open ' +
    last.open.toFixed(2) +
    ', high ' +
    last.high.toFixed(2) +
    ', low ' +
    last.low.toFixed(2) +
    ', close ' +
    last.close.toFixed(2) +
    ', volume ' +
    last.volume
  return (
    <div className="tape-chart">
      <small>
        Trade prices, volume and <span>VWAP</span>
      </small>
      <svg
        viewBox="0 0 500 240"
        className="chart"
        role="img"
        aria-label={text}
        fill="none"
        {...drag(({ x }) => {
          const i = Math.max(0, Math.min(rows.length - 1, Math.floor(((x - 40) / 420) * rows.length)))
          change(rows.length - 1 - i)
        })}
      >
        {seq(4).map((i) => (
          <path
            key={i}
            d={'M40 ' + (24 + i * 44) + 'H460'}
            stroke="#7589904e"
            strokeWidth=".8"
            strokeDasharray="2 4"
          />
        ))}
        <Candles rows={rows} selected={rows.length - 1 - back} />
        <g textAnchor="middle">
          {['09:30', '09:35', '09:40', '09:45'].map((label, i) => (
            <text key={i} x={40 + i * 140} y="235">
              {label}
            </text>
          ))}
        </g>
      </svg>
      <small>Drag across the tape to inspect a bar and its final quote.</small>
    </div>
  )
}

// The bin boundaries are common to the four policies; every path contributes once.
type Policy = ReturnType<typeof simulate>[number]
export function scaleCosts(rows: Policy[]) {
  const values = rows.flatMap((r) => r.costs)
  const lo = 10 * Math.floor(Math.min(...values) / 10)
  const hi = 10 * Math.ceil(Math.max(...values) / 10)
  const bins = rows.map((r) => {
    const counts = Array<number>(55).fill(0)
    for (const v of r.costs) counts[Math.min(54, Math.floor((55 * (v - lo)) / (hi - lo)))]++
    return counts
  })
  const peak = Math.max(...bins.flat())
  return { lo, hi, peak, bins }
}
export function Distribution({
  scale,
  index,
  row,
}: {
  scale: ReturnType<typeof scaleCosts>
  index: number
  row: Policy
}) {
  const { lo, hi, peak, bins } = scale
  const counts = bins[index]
  const x = (v: number) => (330 * (v - lo)) / (hi - lo)
  const mean = x(row.avg)
  const d = counts.map((c, i) => 'M' + (i * 6 + 3) + ' 49v-' + ((46 * c) / peak).toFixed(2)).join(' ')
  return (
    <svg
      className="histogram"
      viewBox="0 0 330 52"
      preserveAspectRatio="none"
      role="img"
      aria-label={
        row.name +
        ' costs across ' +
        row.costs.length +
        ' paths, from ' +
        Math.min(...row.costs).toFixed(2) +
        ' to ' +
        Math.max(...row.costs).toFixed(2) +
        ' basis points.'
      }
    >
      <path d="M0 49H330" stroke="#637d724a" strokeWidth="1" />
      {lo < 0 && hi > 0 && (
        <path d={'M' + x(0) + ' 3V49'} stroke="#81958e" strokeDasharray="1 3" strokeWidth="1.25" />
      )}
      <path d={d} stroke={color[index]} strokeOpacity=".74" strokeWidth="4.75" />
      <path d={'M' + mean + ' 3V51'} stroke="#f2f3ed" strokeWidth="1.5" />
    </svg>
  )
}

export type Traffic = { n: number; nodes: number[]; kind: 'read' | 'write' | 'handoff' | 'idle' }
export function messageRoute(
  op: Operation,
  cluster: Cluster,
  live: number[],
  key: string,
): Omit<Traffic, 'n'> {
  if (op.type === 'toggle') {
    const node = cluster.nodes[op.node]
    if (!node.up && node.hints[key]) return { nodes: [op.node], kind: 'handoff' }
  }
  if ((op.type === 'read' || op.type === 'write') && live.length >= 2)
    return { nodes: live, kind: op.type }
  return { nodes: [], kind: 'idle' }
}
export function Routes({
  coords,
  nodes,
  live,
  owners,
  packet,
}: {
  coords: number[][]
  nodes: Cluster['nodes']
  live: number[]
  owners: number[]
  packet: Traffic
}) {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" data-kind={packet.kind}>
      {seq(4).map((i) => (
        <circle
          key={i}
          cx={50}
          cy={52}
          r={[18, 31, 39, 42][i]}
          stroke={i === 2 ? '#729a87' : '#335249'}
          strokeDasharray={i % 2 ? '1 1.8' : ''}
          strokeWidth={i === 2 ? 0.42 : 0.27}
        />
      ))}
      {seq(60).map((i) => (
        <path
          key={i}
          d={'M50 33v-' + (i % 3 === 0 ? 2 : 1)}
          stroke="#618073"
          strokeWidth=".33"
          transform={'rotate(' + i * 6 + ' 50 52)'}
        />
      ))}
      {coords.map(([x, y], i) => {
        const serving = live.includes(i),
          offline = !nodes[i].up,
          active = packet.nodes.includes(i)
        const ink = offline ? color[3] : serving ? color[0] : '#557366'
        const a = '50,52',
          b = asPoint([x, y])
        const path = 'M' + a + 'L' + b
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={13.35} fill="#0e1616" strokeWidth=".2" stroke={ink} />
            <path
              d={path}
              stroke={ink}
              strokeWidth={serving ? 0.52 : 0.33}
              strokeDasharray={serving ? '' : '1 1.6'}
            />
            {owners.includes(i) && offline && (
              <circle cx={x} cy={y} r={14.1} stroke={ink} strokeDasharray="1 1.6" strokeWidth=".55" />
            )}
            {active && (
              <path
                key={packet.n}
                d={path}
                pathLength={100}
                className={'packet ' + packet.kind}
                stroke={packet.kind === 'read' ? color[2] : color[1]}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeDasharray="6 94"
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}
