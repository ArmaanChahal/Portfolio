import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Copy, Download, Eye, Github, Linkedin, Mail, X } from 'lucide-react'
import { profile, resumes } from '../data'

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 64 32" aria-hidden="true">
      <path
        d="M3 28 16 4 29 28H14 M52 4H43A12 12 0 0 0 43 28H52"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.4"
        strokeLinejoin="round"
        strokeLinecap="square"
      />
      <circle cx="60.5" cy="27.5" r="2.9" fill="var(--mint)" />
    </svg>
  )
}
export function Brand({ id }: { id: string }) {
  if (id === 'microsoft')
    return (
      <svg aria-hidden="true" className="brand" viewBox="0 0 21 21">
        <path fill="#f35325" d="M0 0h10v10H0z" />
        <path fill="#81bc06" d="M11 0h10v10H11z" />
        <path fill="#05a6f0" d="M0 11h10v10H0z" />
        <path fill="#ffba08" d="M11 11h10v10H11z" />
      </svg>
    )
  return (
    <span className={'brand ' + id}>
      <img
        src={'./' + id + '.png'}
        alt=""
        width="40"
        height="40"
        loading={id === 'wlu' || id === 'cjsf' ? 'lazy' : 'eager'}
      />
    </span>
  )
}
export function Socials() {
  return (
    <div className="socials">
      <a href={profile.github} aria-label="GitHub" title="GitHub" target="_blank" rel="noreferrer">
        <Github />
      </a>
      <a href={profile.linkedin} aria-label="LinkedIn" title="LinkedIn" target="_blank" rel="noreferrer">
        <Linkedin />
      </a>
      <a href={'mailto:' + profile.email} aria-label="Email Armaan" title="Email Armaan">
        <Mail />
      </a>
    </div>
  )
}
export async function copyEmail() {
  try {
    await navigator.clipboard.writeText(profile.email)
    return true
  } catch {
    const temp = document.createElement('textarea')
    temp.value = profile.email
    const target = document.querySelector('dialog[open]') ?? document.body
    target.append(temp)
    temp.select()
    const ok = document.execCommand('copy')
    temp.remove()
    return ok
  }
}
export function Email() {
  const [copied, set] = useState(false)
  return (
    <div className="email">
      <a href={'mailto:' + profile.email}>{profile.email}</a>
      <button
        aria-label={copied ? 'Email copied' : 'Copy email'}
        onClick={async () => {
          set(await copyEmail())
          window.setTimeout(() => set(false), 2000)
        }}
      >
        {copied ? <Check /> : <Copy />}
      </button>
    </div>
  )
}
export const ResumeContext = createContext<(index: number) => void>(() => {})
export const pageFor = (file: string) => './' + file.replace('.pdf', '.svg')

export function Downloads({ close }: { close?: () => void }) {
  const show = useContext(ResumeContext)
  return (
    <div className="downloads">
      {resumes.map((r, i) => (
        <div key={r.file} className="resume-row">
          <a
            href={pageFor(r.file)}
            aria-haspopup="dialog"
            aria-label={'Preview ' + r.label + ' resume'}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
              e.preventDefault()
              close?.()
              show(i)
            }}
          >
            <Eye size={17} aria-hidden="true" />
            <span>{r.label}</span>
          </a>
          {!close && (
            <a
              download
              href={'./' + r.file}
              title="Download PDF"
              aria-label={'Download ' + r.label + ' PDF'}
            >
              <Download size={17} />
            </a>
          )}
        </div>
      ))}
    </div>
  )
}
export function ResumeMenu() {
  const [open, set] = useState(false),
    ref = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    function away(e: Event) {
      if (!ref.current?.contains(e.target as Node)) set(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
    }
  }, [])
  return (
    <div
      className="resume-menu"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          set(false)
          button.current?.focus()
        }
      }}
    >
      <button ref={button} className="btn" aria-expanded={open} onClick={() => set(!open)}>
        Resumes
        <ChevronDown size={15} />
      </button>
      {open && (
        <Downloads
          close={() => {
            set(false)
            button.current?.focus({ preventScroll: true })
          }}
        />
      )}
    </div>
  )
}
export function Overlay({
  name,
  children,
  close,
  compact = false,
  action,
}: {
  name: string
  children: ReactNode
  close: () => void
  compact?: boolean
  action?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dlg = ref.current!
    const trigger = document.activeElement
    dlg.showModal()
    const initial =
      dlg.querySelector<HTMLElement>('.search input') ??
      dlg.querySelector<HTMLElement>('.modal-top button')
    initial?.focus({ preventScroll: true })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dlg.close()
      document.body.style.overflow = previousOverflow
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      className={compact ? 'compact' : ''}
      aria-label={name}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-body">
        <header className="modal-top">
          <span className="label">{name}</span>
          {action}
          <button className="round" aria-label="Close" onClick={close}>
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Clock() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Vancouver',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'short',
    })
    const update = () => setTime(fmt.format(new Date()))
    update()
    const id = setInterval(update, 15000)
    return () => clearInterval(id)
  }, [])
  return <time>{time}</time>
}
