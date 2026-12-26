const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const plate = 'M-32 0 0 -15 32 0 0 15Z'
const dark = '#0e191a'
function Phone() {
  return (
    <g transform="rotate(9)">
      <rect x="-23" y="-40" width="46" height="80" rx="6" fill={dark} strokeWidth="2" />
      <path d="M-8 -35h16M-7 35h14M-20 -29h40v59h-40ZM-17 19h23m-23 6h33" />
      <g transform="translate(0 -7)">
        <path d="M-15 -9v-6h6M9 -15h6v6M15 9v6h-6M-9 15h-6v-6" />
        {seq(4).map((i) => (
          <ellipse key={i} rx={i * 2.5 + 3} ry={5 + i * 2.4} transform={'rotate(' + i * 30 + ')'} />
        ))}
      </g>
    </g>
  )
}
function Servers() {
  return (
    <>
      {[19, 1, -17].map((y) => (
        <g key={y} transform={'translate(0 ' + y + ')'}>
          <path d="M-32 0v10l32 15 32 -15V0" fill={dark} />
          <path d={plate} fill={dark} />
          <path d={plate} fill="currentColor" opacity=".19" />
          <path d="M0 15v10M-26 8l5 2M-18 11l4 2M6 17l21 -10" />
        </g>
      ))}
    </>
  )
}
function Tensor() {
  return (
    <g transform="skewY(-20)">
      {seq(5).map((i) => (
        <g key={i} transform={'translate(' + (i * 8 - 36) + ' -24)'}>
          <rect width="40" height="48" fill={dark} />
          {i === 4 && (
            <>
              {seq(6).map((k) => (
                <path key={k} d={'M0 ' + k * 8 + 'h40M' + k * 8 + ' 0v48'} opacity=".68" />
              ))}
              <rect x="8" y="16" width="16" height="16" fill="currentColor" opacity=".72" />
            </>
          )}
        </g>
      ))}
    </g>
  )
}
function Layers() {
  const points = (n: number) => seq(n).map((i) => 16 * (i - (n - 1) / 2))
  const depth = [3, 5, 4, 2]
  return (
    <>
      {depth.map((count, i) =>
        points(count).map((y) => (
          <path
            key={i + ',' + y}
            opacity=".61"
            strokeWidth=".95"
            d={
              i === 3
                ? ''
                : points(depth[i + 1])
                    .map((z) => 'M' + (i * 23 - 34) + ' ' + y + 'l23 ' + (z - y))
                    .join('')
            }
          />
        )),
      )}
      {depth.map((count, i) =>
        points(count).map((y) => (
          <circle key={i + ',' + y} cx={i * 23 - 34} cy={y} r="3.8" fill={dark} />
        )),
      )}
    </>
  )
}
function Graph() {
  return (
    <>
      <path d="M0 -30V-21L-22 -9V11L0 26V34M0 -21L22 -9V11L0 26V-21" />
      {[
        [0, -30],
        [-22, -9],
        [0, -9],
        [22, -9],
        [-22, 11],
        [22, 11],
        [0, 30],
      ].map(([x, y], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
          <path d="M0 -8l9 4v8L0 8l-9 -4v-8Z" fill={dark} />
          <circle r="2" fill="currentColor" />
        </g>
      ))}
    </>
  )
}
function Processor() {
  return (
    <>
      <rect x="-29" y="-29" width="58" height="58" fill={dark} />
      {seq(4).map((i) => (
        <g key={i} transform={'rotate(' + i * 90 + ')'}>
          <path d="M-23 -23h46v14h-46ZM-17 -19v6M-12 -19v6M-7 -19v6M4 -19v6" />
          {seq(10).map((k) => (
            <path key={k} d={'M' + (k * 5 - 22.5) + ' -36v7'} />
          ))}
        </g>
      ))}
      <rect x="-6" y="-6" width="12" height="12" fill="currentColor" />
    </>
  )
}
function Timing() {
  return (
    <>
      <circle r="30" cy="5" fill={dark} />
      <path d="M-9 -36h18v5h-18ZM0 -31v6M22 -18l6 -6m-4 -4 8 8" />
      <g transform="translate(0 5)">
        {seq(36).map((i) => (
          <path key={i} transform={'rotate(' + 10 * i + ')'} d={'M0 -26v' + (i % 3 ? 3 : 6)} />
        ))}
        <path d="M-4 5L15 -16M0 0v-13" />
        <circle r="3" fill={dark} />
      </g>
    </>
  )
}
const icons = { clinic: [Phone, Servers, Tensor, Layers], compiler: [Tensor, Graph, Processor, Timing] }
export function PipelineArt({ id, index }: { id: keyof typeof icons; index: number }) {
  const Drawing = icons[id][index]
  return (
    <svg
      aria-hidden="true"
      className="pipeline-art"
      viewBox="-60 -50 120 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
    >
      <circle r="45" opacity=".43" strokeDasharray=".7 3.5" />
      <path d="M-55 0H55M0 -47V47" strokeDasharray="2 3" opacity=".38" strokeWidth=".8" />
      <Drawing />
    </svg>
  )
}
