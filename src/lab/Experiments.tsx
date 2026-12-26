import { useId, useMemo, useReducer, useState, type PointerEvent } from 'react'
import { RefreshCw, RotateCcw } from 'lucide-react'
import {
  assets,
  bars,
  efficient,
  initialCluster,
  operate,
  orderBook,
  pick,
  policies,
  replicas,
  simulate,
  train,
  type Allocation,
  type Operation,
} from './models'
import type { ProjectId } from '../data'
import {
  AllocationMap,
  color,
  Distribution,
  scaleCosts,
  Routes,
  messageRoute,
  TapeChart,
  type Traffic,
} from './Charts'
const pct = (v: number) => (v * 100).toFixed(2) + '%'
const num = (n: number) => n.toLocaleString('en-US')
function Slider({
  name,
  val,
  min,
  max,
  step = 1,
  format,
  onChange,
}: {
  name: string
  val: number
  min: number
  max: number
  step?: number
  format: string
  onChange: (value: number) => void
}) {
  return (
    <label className="slider">
      <span>
        {name}
        <output>{format}</output>
      </span>
      <input
        type="range"
        aria-label={name}
        style={{ '--progress': (100 * (val - min)) / (max - min) + '%' } as React.CSSProperties}
        aria-valuetext={format}
        value={val}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  )
}
function Select({
  label,
  values,
  active,
  change,
}: {
  label: string
  values: string[]
  active: number
  change: (n: number) => void
}) {
  return (
    <div role="group" className="segments" aria-label={label}>
      {values.map((v, i) => (
        <button key={v} aria-pressed={i === active} onClick={() => change(i)}>
          {v}
        </button>
      ))}
    </div>
  )
}
function Metric({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{text}</strong>
    </div>
  )
}
function Grid() {
  return (
    <g stroke="#90b3a72d" strokeDasharray="3 5" strokeWidth="1">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={'M56 ' + (20 + 50 * i) + 'h414'} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={'M' + (56 + 103.5 * i) + ' 20v200'} />
      ))}
    </g>
  )
}
export function FrontierChart({
  points,
  selected,
  change,
}: {
  points: ReturnType<typeof efficient>
  selected: Allocation
  change: (risk: number) => void
}) {
  const x = (a: Allocation) => 56 + ((a.vol - 0.04) / 0.24) * 414,
    y = (a: Allocation) => 220 - ((a.net - 0.03) / 0.1) * 200
  // Convert screen coordinates back into SVG units before inverting the volatility scale.
  const trace = (event: PointerEvent<SVGSVGElement>) => {
    const transform = event.currentTarget.getScreenCTM()
    if (!transform) return
    const { x: position } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      transform.inverse(),
    )
    const lo = x(points.edge[0]),
      hi = x(points.edge.at(-1)!)
    if (hi > lo) change(Math.max(0, Math.min(100, Math.round((100 * (position - lo)) / (hi - lo)))))
  }
  const cloud = useMemo(() => {
    const groups: string[][] = Array.from({ length: 16 }, () => [])
    const ranked = [...points.set].sort((a, b) => a.weights[2] - b.weights[2])
    const dots = ranked
      .map((p) => {
        const pair = x(p).toFixed(1) + ',' + y(p).toFixed(1)
        const band = Math.round(p.weights[1] * 90)
        if (band % 6 === 0) groups[band / 6].push(pair)
        return 'M' + pair + 'h.1'
      })
      .join('')
    return {
      dots,
      lines: groups
        .filter((g) => g.length >= 2)
        .map((g) => 'M' + g.join(' '))
        .join(''),
    }
  }, [points])
  const d = points.edge.map((a) => x(a).toFixed(2) + ',' + y(a).toFixed(2)).join(' ')
  const cx = x(selected),
    cy = y(selected)
  return (
    <svg
      className="chart frontier-chart"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        trace(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) trace(event)
      }}
      viewBox="0 0 500 265"
      role="img"
      aria-label={
        'Efficient frontier. Selected volatility ' +
        pct(selected.vol) +
        ', expected net return ' +
        pct(selected.net)
      }
    >
      <Grid />
      {[3, 5.5, 8, 10.5, 13].map((v, i) => (
        <text key={i} x="44" y={225 - 50 * i} textAnchor="end">
          {v}%
        </text>
      ))}
      {[4, 10, 16, 22, 28].map((v, i) => (
        <text key={i} x={56 + 103.5 * i} y="246" textAnchor="middle">
          {v}%
        </text>
      ))}
      <path d={cloud.dots} stroke="#76dcc096" strokeWidth="1.3" strokeLinecap="round" />
      <path d={cloud.lines} stroke="#8dc8e6a3" strokeWidth="1.1" fill="none" />
      <polyline points={d} stroke={color[0]} fill="none" strokeWidth="2.8" className="trace" />
      <path d={'M56 ' + cy + 'H' + cx + 'V220'} fill="none" stroke={color[1]} strokeDasharray="4 4" />
      <circle cx={cx} cy={cy} r="11" fill="#e6c18b24" />
      <circle cx={cx} cy={cy} r="5.5" fill={color[1]} stroke="#101a18" strokeWidth="2" />
    </svg>
  )
}
export function Frontier() {
  const [risk, R] = useState(45),
    [cap, C] = useState(75),
    [cost, B] = useState(10)
  const points = useMemo(() => efficient(cap, cost), [cap, cost])
  const best = pick(points.edge, risk)
  return (
    <div className="experiment">
      <div className="lab-grid">
        <div>
          <small>Net return vs. annual volatility</small>
          <FrontierChart points={points} selected={best} change={R} />
          <span className="frontier-guide">
            Drag on the chart or the triangle to change the allocation.
          </span>
          <div className="readouts" aria-live="polite">
            <Metric label="Net return" text={pct(best.net)} />
            <Metric label="Volatility" text={pct(best.vol)} />
            <Metric label="Trading cost" text={(best.cost * 1e4).toFixed(1) + ' bp'} />
          </div>
        </div>
        <div className="controls">
          <Slider name="Risk tolerance" min={0} max={100} val={risk} format={risk + '%'} onChange={R} />
          <Slider
            name="Max weight per asset"
            min={40}
            max={100}
            step={5}
            val={cap}
            format={cap + '%'}
            onChange={C}
          />
          <Slider name="Cost per trade" min={0} max={50} val={cost} format={cost + ' bp'} onChange={B} />
          <div className="weight-breakdown">
            <AllocationMap edge={points.edge} set={points.set} best={best} change={R} />
            <div className="weight-key">
              <div className="allocation">
                {best.weights.map((w, i) => (
                  <div key={i} style={{ width: 100 * w + '%', background: color[i] }} />
                ))}
              </div>
              {best.weights.map((w, i) => (
                <div className="keyrow" key={i}>
                  <i style={{ background: color[i] }} />
                  {assets[i]} <b>{(w * 100).toFixed(1)}%</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <details>
        <summary>How the frontier is calculated</summary>
        <p>
          Each corner of the triangle puts all the weight in one asset. The dotted region contains the
          allowed mixes. Tightening the cap cuts off the corners. Drag on the triangle to choose the
          nearest available point on the white frontier.
        </p>
        <p>
          I enumerate long-only allocations in 1/90 increments. Expected annual returns are 4.2%, 7.8%
          and 12.6%. Volatilities are 6.5%, 14.6% and 27.6%. Pairwise correlations are 0.19, −0.08 and
          0.42 in asset order. Net return deducts the cost of one-way turnover from an equal split. The
          fine lines hold the balanced weight fixed. Each mint point on the upper boundary has the best
          net return available at its risk level. Risk tolerance sets the volatility budget between the
          two ends of that boundary.
        </p>
      </details>
    </div>
  )
}
export function Store() {
  const [cluster, dispatch] = useReducer(operate, undefined, initialCluster)
  const [key, setKey] = useState('alpha'),
    [value, setValue] = useState('42')
  const owners = replicas(key),
    live = owners.filter((i) => cluster.nodes[i].up)
  const [packet, setPacket] = useState<Traffic>({ n: 0, kind: 'idle', nodes: [] })
  function send(op: Operation) {
    setPacket({ n: packet.n + 1, ...messageRoute(op, cluster, live, key) })
    dispatch(op)
  }
  const coords = cluster.nodes.map((_, i) => {
    const t = (i * 2 * Math.PI) / 5 - Math.PI / 2
    return [50 + Math.cos(t) * 39, 52 + Math.sin(t) * 39]
  })
  return (
    <div className="experiment">
      <div className="lab-grid store">
        <div className="ring">
          <Routes coords={coords} live={live} owners={owners} nodes={cluster.nodes} packet={packet} />
          <div className="quorum">
            <strong className={live.length < 2 ? 'bad' : ''}>{live.length} / 3</strong>
            <small>{live.length < 2 ? 'No quorum' : 'Quorum ready'}</small>
          </div>
          {coords.map(([x, y], i) => {
            const node = cluster.nodes[i],
              entry = node.data[key]
            return (
              <button
                key={i}
                className={node.up ? (live.includes(i) ? 'owner' : '') : 'down'}
                style={{ left: x + '%', top: y + '%' }}
                onClick={() => send({ type: 'toggle', node: i })}
                title={(node.up ? 'Disable' : 'Restore') + ' node ' + (i + 1)}
              >
                {!node.up && node.hints[key] && (
                  <i className="pending" aria-label="Pending update" role="img" />
                )}
                <strong>N{i + 1}</strong>
                <span>
                  {!node.up
                    ? 'Offline'
                    : !entry
                      ? owners.includes(i)
                        ? 'Replica'
                        : 'Online'
                      : 'v' + entry.version + ' · ' + entry.value}
                </span>
              </button>
            )
          })}
        </div>
        <div className="controls">
          <small>Toggle a node to simulate a failure.</small>
          <label className="field">
            Key
            <select
              value={key}
              onChange={(e) => {
                setKey(e.target.value)
                setPacket({ n: packet.n + 1, kind: 'idle', nodes: [] })
              }}
            >
              {['alpha', 'beta', 'gamma', 'price'].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Value
            <input
              maxLength={8}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && value.trim()) send({ type: 'write', key, value })
              }}
            />
          </label>
          <div className="commands">
            <button
              className="btn primary"
              disabled={!value.trim()}
              onClick={() => send({ type: 'write', key, value })}
            >
              Write
            </button>
            <button className="btn" onClick={() => send({ type: 'read', key })}>
              Read
            </button>
            <button className="round" aria-label="Reset cluster" onClick={() => send({ type: 'reset' })}>
              <RotateCcw size={16} />
            </button>
          </div>
          <p role="status" className="event" key={cluster.log[0]}>
            {cluster.log[0]}
          </p>
          <small>Replica set · {owners.map((i) => 'N' + (i + 1)).join(', ')}</small>
        </div>
      </div>
      <details>
        <summary>Replication rules and event log</summary>
        <p>
          A key hashes to three clockwise neighbours. A read or write needs two live copies. A successful
          write queues a hint for an offline replica. Restoring it replays that hint. Reads repair stale
          copies. This model uses one writer, fixed membership and memory-only state.
        </p>
        <ol>
          {cluster.log.map((v, i) => (
            <li key={i}>{v}</li>
          ))}
        </ol>
      </details>
    </div>
  )
}
export function Execution() {
  const [sigma, S] = useState(25),
    [size, Q] = useState(4),
    [horizon, H] = useState(1),
    [seed, rerun] = useState(17)
  const [isolate, selectPolicy] = useState<number | null>(null)
  const minutes = [30, 60, 120][horizon]
  const result = useMemo(() => simulate(size, sigma, minutes, seed), [size, sigma, minutes, seed])
  const scale = useMemo(() => scaleCosts(result), [result])
  return (
    <div className="experiment">
      <div className="lab-grid">
        <div>
          <small>Shares remaining over {minutes} minutes</small>
          <svg
            viewBox="0 0 500 265"
            className="chart"
            role="img"
            aria-label="Mean remaining inventory for the four execution policies"
          >
            <Grid />
            {[0, 25, 50, 75, 100].map((v, i) => (
              <text key={i} x="44" y={225 - 50 * i} textAnchor="end">
                {v}%
              </text>
            ))}
            {[0, 0.5, 1].map((t) => (
              <text key={t} x={56 + 414 * t} y="246" textAnchor="middle">
                {minutes * t}m
              </text>
            ))}
            {result.map(({ remaining }, i) => (
              <polyline
                className="trace"
                key={i}
                points={remaining
                  .map((v, j) => 56 + (414 * j) / (remaining.length - 1) + ',' + (220 - 200 * v))
                  .join(' ')}
                stroke={color[i]}
                fill="none"
                strokeWidth={isolate === i ? 3.5 : 2.5}
                opacity={isolate === null || isolate === i ? 1 : 0.18}
                strokeDasharray={i === 2 ? '5 3' : undefined}
              />
            ))}
          </svg>
        </div>
        <div className="controls">
          <Slider
            name="Order size"
            min={1}
            max={10}
            val={size}
            format={size + '% of ADV'}
            onChange={Q}
          />
          <Slider
            name="Annual volatility"
            min={5}
            max={60}
            step={5}
            val={sigma}
            format={sigma + '%'}
            onChange={S}
          />
          <small>Execution horizon</small>
          <Select
            label="Execution horizon"
            active={horizon}
            values={['30 min', '60 min', '120 min']}
            change={H}
          />
          <button className="rerun" onClick={() => rerun(seed + 1)}>
            <RefreshCw size={15} />
            Run 320 new paths
          </button>
        </div>
      </div>
      <table className="strategy-table">
        <caption>Cost across 320 paths per policy. Select a policy to trace its schedule.</caption>
        <thead>
          <tr>
            <th>Policy</th>
            <th>Mean cost</th>
            <th>Std. deviation</th>
            <th>Cost distribution</th>
          </tr>
        </thead>
        <tbody>
          {result.map((r, i) => (
            <tr key={i} className={isolate === i ? 'selected-policy' : ''}>
              <td>
                <button
                  aria-pressed={isolate === i}
                  onClick={() => selectPolicy(isolate === i ? null : i)}
                >
                  <i style={{ background: color[i] }} />
                  {policies[i]}
                </button>
              </td>
              <td>{r.avg.toFixed(2)} bp</td>
              <td>{r.sd.toFixed(2)} bp</td>
              <td>
                <Distribution scale={scale} index={i} row={r} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <small className="distribution-key">
        All histograms run from {scale.lo} to {scale.hi} bp. The white line marks the mean.
      </small>
      <details>
        <summary>Model assumptions</summary>
        <p>
          ADV means average daily volume. The model uses 320 shared paths, five-minute steps, stochastic
          volatility and a U-shaped expected volume profile. Each buy pays a 1.5 bp half-spread,
          temporary impact of 16 bp times participation and permanent impact of 85 bp per ADV. Costs are
          measured from the arrival price. The participation rule completes any residual at the deadline.
          The Almgren–Chriss illustration uses a hyperbolic inventory curve with a volatility-dependent
          urgency parameter.
        </p>
      </details>
    </div>
  )
}
const queryNames = ['OHLCV', 'VWAP', 'Spread', 'Imbalance']
const periods = [5, 15, 30, 60, 180]
export function Ticks() {
  const [period, setPeriod] = useState(2),
    [query, setQuery] = useState(1),
    [bar, setBar] = useState(0)
  const rows = bars(periods[period]),
    last = rows.at(-1 - bar)!
  const book = orderBook(last.last),
    max = Math.max(...book.map((s) => s.at(-1)!.total))
  const stamp = (t: number) =>
    '09:' + String(30 + Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
  const value = (r: typeof last) =>
    [
      [r.open, r.high, r.low, r.close].map((v) => v.toFixed(2)).join(' / ') + ' / ' + r.volume,
      r.vwap.toFixed(4),
      '$' + r.spread.toFixed(4),
      pct(r.imbalance),
    ][query]
  const uid = useId()
  return (
    <div className="experiment">
      <div className="lab-grid">
        <div>
          <small>Market depth · {stamp(last.last.time)}</small>
          <svg
            viewBox="0 0 500 265"
            role="img"
            className="chart"
            aria-label="Cumulative bid and ask sizes by price"
          >
            <Grid />
            {book.map((side, i) => {
              const stroke = i ? color[3] : color[0],
                start = i ? 270 : 254,
                sign = i ? 1 : -1
              const d = side
                .map((p, j) => 'H' + (start + sign * j * 9) + 'V' + (220 - (195 * p.total) / max))
                .join(' ')
              return (
                <g key={i}>
                  <path
                    d={'M' + start + ' 220' + d + 'V220Z'}
                    fill={stroke + '20'}
                    stroke={stroke}
                    strokeWidth="2.1"
                  />
                  <text x={start + sign * 30} y="36" textAnchor="middle" style={{ fill: stroke }}>
                    {i ? 'Asks' : 'Bids'}
                  </text>
                  <text x={start + sign * 47} y="246" textAnchor="middle">
                    {side[0].price.toFixed(2)}
                  </text>
                </g>
              )
            })}
          </svg>
          <div className="readouts">
            <Metric label="Best bid" text={'$' + last.last.bid.toFixed(2)} />
            <Metric label="Best ask" text={'$' + last.last.ask.toFixed(2)} />
            <Metric label="Bar volume" text={num(last.volume)} />
          </div>
        </div>
        <div className="controls">
          <small>Aggregation interval</small>
          <Select
            label="Aggregation interval"
            active={period}
            values={['5s', '15s', '30s', '1m', '3m']}
            change={(v) => {
              setPeriod(v)
              setBar(0)
            }}
          />
          <Slider
            name="Bars back"
            min={0}
            max={rows.length - 1}
            val={bar}
            format={String(bar)}
            onChange={setBar}
          />
          <label htmlFor={uid} className="field">
            Query
            <select id={uid} value={query} onChange={(e) => setQuery(+e.target.value)}>
              {queryNames.map((n, i) => (
                <option key={i} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <p className="event" role="status">
            {queryNames[query]} · {value(last)}
          </p>
        </div>
      </div>
      <TapeChart rows={rows} back={bar} change={setBar} />
      <details>
        <summary>Query definitions and recent bars</summary>
        <p>
          One simulated trade per second uses the most recent prior or simultaneous quote. The book
          extends that top quote with simulated depth. Each bar reports open, high, low, close and total
          volume, volume-weighted trade price, mean spread or signed depth imbalance.
        </p>
        <table>
          <thead>
            <tr>
              <th>Start</th>
              <th>{queryNames[query]}</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .slice(Math.max(0, rows.length - bar - 4), rows.length - bar)
              .reverse()
              .map((r) => (
                <tr key={r.time}>
                  <td>{stamp(r.time)}</td>
                  <td>{value(r)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
export function Federated() {
  const [skew, change] = useState(5),
    [rounds, step] = useState(12)
  const { avg, admm, optimum } = train(skew)
  return (
    <div className="experiment">
      <div className="lab-grid">
        <div>
          <small>Global estimate by communication round</small>
          <svg
            className="chart"
            viewBox="0 0 500 265"
            role="img"
            aria-label="FedAvg and ADMM approach the weighted optimum"
          >
            <Grid />
            {[0, 2, 4, 6, 8].map((v, i) => (
              <text key={i} x="30" y={225 - 50 * i}>
                {v}
              </text>
            ))}
            {[0, 6, 12, 18].map((t) => (
              <text key={t} x={56 + 23 * t} y="246" textAnchor="middle">
                {t}
              </text>
            ))}
            <path d={'M56 ' + (220 - optimum * 25) + 'h414'} stroke="#f8f5ec" strokeDasharray="5 4" />
            {[avg, admm].map((arr, i) => (
              <g key={i}>
                <polyline
                  key={i}
                  points={arr
                    .slice(0, rounds + 1)
                    .map((v, j) => 56 + 23 * j + ',' + (220 - 25 * v))
                    .join(' ')}
                  stroke={color[i]}
                  strokeWidth="3"
                  fill="none"
                />
                {arr.slice(0, rounds + 1).map((v, j) => (
                  <circle
                    key={j}
                    cx={56 + 23 * j}
                    cy={220 - 25 * v}
                    r={j === rounds ? 5 : 2.7}
                    fill="#0e1616"
                    stroke={color[i]}
                    strokeWidth="1.8"
                  />
                ))}
              </g>
            ))}
          </svg>
        </div>
        <div className="controls">
          <Slider
            name="Third client weight"
            min={1}
            max={9}
            val={skew}
            onChange={change}
            format={skew + '×'}
          />
          <Slider
            name="Training rounds"
            min={1}
            max={18}
            val={rounds}
            onChange={step}
            format={String(rounds)}
          />
          <div className="clients">
            <small>Client weights</small>
            <svg
              viewBox="0 0 300 28"
              role="img"
              aria-label={'Client weights in a ratio of 1 to 1 to ' + skew}
            >
              {Array.from({ length: 2 + skew }, (_, i) => {
                const length = 300 / (2 + skew)
                return (
                  <g key={i}>
                    <rect
                      x={i * length + 1}
                      y="5"
                      width={length - 2}
                      height="17"
                      fill={['#7dacd7', '#c1dfdb', '#90e0b8'][Math.min(i, 2)]}
                    />
                    {Array.from({ length: 4 }, (_, k) => (
                      <path
                        key={k}
                        d={'M' + (i * length + 4 + k * 4) + ' 8v11'}
                        stroke="#142622"
                        strokeWidth="1"
                      />
                    ))}
                  </g>
                )
              })}
            </svg>
          </div>
          {['FedAvg', 'ADMM', 'Optimum'].map((k, i) => (
            <div key={i} className="keyrow">
              <i style={{ background: i === 2 ? '#fff' : color[i] }} />
              {k}
              <b>{[avg[rounds], admm[rounds], optimum][i].toFixed(4)}</b>
            </div>
          ))}
        </div>
      </div>
      <p>
        Three clients minimize quadratic losses centered at 1, 3 and 9. The third client controls a
        larger share of the data. FedAvg takes a local gradient step of 0.28. Consensus ADMM uses a
        penalty of 0.4.
      </p>
    </div>
  )
}
export function Experiment({ id }: { id: ProjectId }) {
  switch (id) {
    case 'equity':
      return <Frontier />
    case 'ticks':
      return <Ticks />
    case 'store':
      return <Store />
    case 'execution':
      return <Execution />
    case 'federated':
      return <Federated />
    default:
      return null
  }
}
