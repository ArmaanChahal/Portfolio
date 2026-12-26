import { useState } from 'react'
import {
  BookOpen,
  Link2,
  Check,
  Smartphone,
  Server,
  SlidersHorizontal,
  BrainCircuit,
  Layers,
  GitBranch,
  Cpu,
  ChartSpline,
  Github,
  Globe,
} from 'lucide-react'
import { type Project, type ProjectId, projects, projectById } from '../data'
import { Experiment } from '../lab/Experiments'
import { Preview } from '../art/Preview'

const flows = {
  clinic: [
    [
      'Mobile app',
      Smartphone,
      'The Expo client authenticates with Supabase and submits the chosen image. No patient data is used in this diagram.',
    ],
    [
      'API',
      Server,
      'FastAPI on EC2 receives the request. The endpoint selects either the MRI classifier or the chest X-ray classifier.',
    ],
    [
      'Preprocessing',
      SlidersHorizontal,
      'The service prepares the input tensor for the selected model, keeping image transformations alongside the inference code.',
    ],
    [
      'Inference',
      BrainCircuit,
      'The CNN produces class predictions. The service returns them to the mobile client, where the app renders the result.',
    ],
  ],
  compiler: [
    [
      'PyTorch',
      Layers,
      'The original model supplies reference outputs for fixed inputs. The study included fully connected subnets and ResNet-18.',
    ],
    [
      'ONNX',
      GitBranch,
      'Export creates a graph of operators and tensors. Comparing the graph output with the PyTorch reference checks that the conversion preserved predictions.',
    ],
    [
      'TVM / LLVM',
      Cpu,
      'TVM imports and lowers the graph. LLVM compiles the lowered operations into machine code for the target processor.',
    ],
    [
      'Evaluation',
      ChartSpline,
      'Inference latency measures the wait for a prediction. Throughput measures work per unit time. The two respond differently to batching.',
    ],
  ],
} as const

function Pipeline({ id }: { id: 'clinic' | 'compiler' }) {
  const [stage, select] = useState(0)
  const steps = flows[id]
  return (
    <div className="pipeline">
      <div>
        {steps.map(([title, Icon], i) => (
          <button
            key={title}
            onClick={() => select(i)}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') select(i)
            }}
            onFocus={() => select(i)}
            aria-pressed={i === stage}
          >
            <Icon size={25} />
            {title}
          </button>
        ))}
      </div>
      <p aria-live="polite">{steps[stage][2]}</p>
    </div>
  )
}
const demoTitles: Record<ProjectId, string> = {
  equity: 'Efficient frontier',
  ticks: 'Market data workstation',
  store: 'Replica playground',
  execution: 'Execution schedules',
  compiler: 'Compilation steps',
  clinic: 'Prediction pipeline',
  federated: 'Convergence experiment',
}
export default function Study({
  project: p,
  open,
}: {
  project: Project
  open: (id: ProjectId) => void
}) {
  const [copied, set] = useState(false),
    [copyFallback, fallback] = useState(false)
  const next = projects[(projects.indexOf(p) + 1) % projects.length].id
  const url = location.href
  const headings: Record<ProjectId, string> = {
    equity: 'Separating alpha from sector exposure',
    ticks: 'Matching asynchronous trades and quotes',
    store: 'Reconciling stale replicas',
    clinic: 'Keeping preprocessing consistent',
    execution: 'Balancing market impact and price risk',
    compiler: 'Checking for prediction drift',
    federated: 'Training across uneven datasets',
  }
  const visual = p.id === 'clinic' || p.id === 'compiler'
  return (
    <article className="study">
      <h2>{p.title}</h2>
      <p className="lead">{p.overview}</p>
      <p className="tools-used">
        <span className={'status ' + (p.developing ? 'ongoing' : '')}>
          {p.developing ? 'In development' : p.id === 'federated' ? 'Research completed' : 'Implemented'}
        </span>{' '}
        · {p.tech.join(' · ')}
      </p>
      <div className="instrument">
        <div className="bench">
          <h3>{demoTitles[p.id]}</h3>
          <span className="synthetic">
            {visual ? 'Architecture' : p.id === 'store' ? 'Simulation' : 'Synthetic data'}
          </span>
        </div>
        {visual ? (
          <>
            <Preview id={p.id} />
            <Pipeline id={p.id as 'clinic' | 'compiler'} />
          </>
        ) : (
          <Experiment id={p.id} />
        )}
      </div>
      {[
        headings[p.id],
        'Architecture',
        'Design trade-off',
        'Implementation',
        p.developing ? 'Development status' : 'Results',
      ].map((title, i) => (
        <section className="note" key={i}>
          <h3>{title}</h3>
          <p>{[p.problem, p.architecture, p.decision, p.implementation, p.outcome][i]}</p>
        </section>
      ))}
      <div className="linkbar">
        {p.links?.map((l, i) => (
          <a key={l.text} className="text-button" href={l.url} target="_blank" rel="noreferrer">
            {i ? <Globe size={16} /> : <Github size={16} />}
            {l.text}
          </a>
        ))}
        <button
          className="text-button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              set(true)
            } catch {
              fallback(true)
            }
          }}
        >
          {copied ? <Check size={17} /> : <Link2 size={17} />}
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </div>
      {copyFallback && (
        <input aria-label="Case study link" readOnly value={url} onFocus={(e) => e.target.select()} />
      )}
      <button className="next-project" onClick={() => open(next)}>
        <BookOpen size={18} /> Next study · {projectById(next).short}
      </button>
    </article>
  )
}
