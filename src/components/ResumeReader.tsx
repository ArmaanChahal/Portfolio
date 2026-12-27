import { useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { profile, resumes } from '../data'
import { pageFor } from './UI'
import documents from './resumeText.json'

const headings = [
  'Education',
  'Work Experience',
  'Projects',
  'Technical Skills & Tools',
  'Certifications:',
]

function TextView({ file }: { file: string }) {
  const { lines, links } = documents[file as keyof typeof documents]
  const [name, , ...body] = lines
  let section = ''
  return (
    <article className="typeset">
      <h2>{name}</h2>
      <div className="reader-address">
        {profile.location}
        <a href={'mailto:' + profile.email}>{profile.email}</a>
        <a href={profile.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <a href={profile.url} target="_blank" rel="noreferrer">
          Website
        </a>
      </div>
      {body.map((line, i) => {
        if (headings.includes(line)) {
          section = line
          return <h3 key={i}>{line.replace(/:$/, '')}</h3>
        }
        if (line.startsWith('•'))
          return (
            <p key={i} className="reader-bullet">
              {line.slice(1).trim()}
            </p>
          )
        const [title, date] = line.split('\t')
        if (date || section === 'Projects') {
          const [project, stack] = title.replace(' (link to website) (github)', '').split(/ \| (.*)/)
          return (
            <h4 key={i}>
              {project}
              {title.includes('(link to website)') && (
                <span className="reader-address">
                  {links
                    .filter((l) => l.label === 'link to website' || l.label === 'github')
                    .map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noreferrer">
                        {l.label === 'github' ? 'App source' : 'MRI project site'}
                      </a>
                    ))}
                </span>
              )}
              {(date || stack) && <small>{date || stack}</small>}
            </h4>
          )
        }
        const [label, detail] = title.split(/: (.*)/)
        return (
          <p key={i}>
            <strong>{label}</strong>
            {detail && ': ' + detail}
          </p>
        )
      })}
    </article>
  )
}

export default function ResumeReader({
  index,
  choose,
}: {
  index: number
  choose: (index: number) => void
}) {
  const [reading, setReading] = useState(() => matchMedia('(max-width: 640px)').matches)
  const [failed, fail] = useState('')
  const [zoom, setZoom] = useState(100)
  const pane = useRef<HTMLDivElement>(null)
  const { file, label } = resumes[index]
  const text = reading || failed === file
  function resize(value: number) {
    const el = pane.current!
    const middle = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth
    const top = el.scrollTop / el.scrollHeight
    setZoom(value)
    requestAnimationFrame(() => {
      el.scrollLeft = middle * el.scrollWidth - el.clientWidth / 2
      el.scrollTop = top * el.scrollHeight
    })
  }
  return (
    <div className="reader">
      <div className="reader-tools">
        <div role="group" aria-label="Resume version" className="reader-options">
          {['Software / ML', 'Quant / Research'].map((title, i) => (
            <button
              key={title}
              aria-pressed={index === i}
              onClick={() => {
                if (i !== index) {
                  choose(i)
                  setZoom(100)
                }
              }}
            >
              {title}
            </button>
          ))}
        </div>
        <div className="reader-views">
          <div role="group" aria-label="Reading mode" className="reader-options">
            <button
              aria-pressed={!text}
              onClick={() => {
                fail('')
                setReading(false)
              }}
            >
              Page
            </button>
            <button aria-pressed={text} onClick={() => setReading(true)}>
              Text
            </button>
          </div>
          {!text && (
            <div className="reader-zoom" role="group" aria-label="Page zoom">
              <button aria-label="Zoom out" disabled={zoom === 75} onClick={() => resize(zoom - 25)}>
                <Minus size={16} />
              </button>
              <button title="Fit width" aria-label={zoom + '%, fit width'} onClick={() => resize(100)}>
                {zoom}%
              </button>
              <button aria-label="Zoom in" disabled={zoom === 250} onClick={() => resize(zoom + 25)}>
                <Plus size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div
        ref={pane}
        key={file + text}
        className="reader-page"
        tabIndex={0}
        role="region"
        aria-label={label + ' resume'}
      >
        {text ? (
          <TextView file={file} />
        ) : (
          <div className="reader-sheet" style={{ width: zoom + '%' }}>
            <img
              key={file}
              src={pageFor(file)}
              alt={'Armaan Chahal, ' + label + ' resume. Select Text to read the contents.'}
              width={612}
              height={792}
              onError={() => fail(file)}
            />
            {documents[file as keyof typeof documents].links.map(
              ({ label, href, left, top, width, height }) => (
                <a
                  key={href}
                  href={href}
                  title={label}
                  aria-label={
                    label === 'github'
                      ? 'AI Clinic on GitHub'
                      : label === 'link to website'
                        ? 'MRI project site'
                        : label
                  }
                  target={href.startsWith('https') ? '_blank' : undefined}
                  rel="noreferrer"
                  style={{
                    left: (left / 612) * 100 + '%',
                    top: (top / 792) * 100 + '%',
                    width: (width / 612) * 100 + '%',
                    height: (height / 792) * 100 + '%',
                  }}
                />
              ),
            )}
          </div>
        )}
      </div>
    </div>
  )
}
