/* Page-wide UI pieces of the old page, as React: toast messages, the modal (title, body, buttons), the side
   drawer and the screenshot lightbox. They can be called from anywhere (toast('...'), modal({...})): the
   <UiHost/> mounted once in App draws them. Same CSS classes as the old page (.toast, .modal-bg, .drawer, .lb). */
import { useEffect, useState, type ReactNode } from 'react'
import { track } from './track'

export type ModalButton = { label: string; cls?: string; keep?: boolean; fn?: () => void | Promise<void> }
export type ModalSpec = { title: string; body: ReactNode; buttons: ModalButton[]; width?: string }
type Toast = { id: number; text: string }
type Drawer = { title: string; body: ReactNode } | null
type Lightbox = { shots: { src: string; caption?: string }[]; at: number } | null

let setToasts: ((f: (t: Toast[]) => Toast[]) => void) | null = null
let setModalState: ((m: ModalSpec | null) => void) | null = null
let setDrawerState: ((d: Drawer) => void) | null = null
let setLbState: ((l: Lightbox) => void) | null = null
let tid = 0

export function toast(text: string) {
  track('message', { text: String(text).slice(0, 400) })
  const id = ++tid
  setToasts?.((t) => [{ id, text: String(text) }, ...t])
  setTimeout(() => setToasts?.((t) => t.filter((x) => x.id !== id)), 4500)
}

export function modal(spec: ModalSpec) {
  if (!spec.title.startsWith('Tracker')) track('popup', { title: spec.title.slice(0, 160), buttons: spec.buttons.map((b) => b.label) })
  setModalState?.(spec)
}
export const closeModal = () => setModalState?.(null)

/** Yes/No question as a modal; resolves true for the confirming button. */
export function confirmBox(title: string, body: ReactNode, yes = 'OK', yesCls = 'p'): Promise<boolean> {
  return new Promise((resolve) => modal({ title, body, buttons: [{ label: 'Cancel', fn: () => resolve(false) }, { label: yes, cls: yesCls, fn: () => resolve(true) }] }))
}

export const openDrawer = (title: string, body: ReactNode) => setDrawerState?.({ title, body })
export const closeDrawer = () => setDrawerState?.(null)
export const openLightbox = (shots: { src: string; caption?: string }[], at = 0) => setLbState?.({ shots, at })

export function UiHost() {
  const [toasts, st] = useState<Toast[]>([])
  const [m, sm] = useState<ModalSpec | null>(null)
  const [dr, sd] = useState<Drawer>(null)
  const [lb, sl] = useState<Lightbox>(null)
  useEffect(() => {
    setToasts = st
    setModalState = sm
    setDrawerState = sd
    setLbState = sl
    return () => {
      setToasts = setModalState = setDrawerState = setLbState = null
    }
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (lb) sl(null)
      else if (dr) sd(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lb, dr])
  const press = (b: ModalButton) => {
    if (m && !m.title.startsWith('Tracker')) track('popup answer', { title: m.title.slice(0, 160), pressed: b.label })
    if (!b.keep) sm(null)
    void b.fn?.()
  }
  const shot = lb ? lb.shots[lb.at] : null
  return (
    <>
      {m && (
        <div className="modal-bg" id="modal">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="mTitle" style={m.width ? { width: m.width } : undefined}>
            <h3 id="mTitle">{m.title}</h3>
            <div id="mBody">{m.body}</div>
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }} id="mFoot">
              {m.buttons.map((b, i) => (
                <button key={i} className={`btn ${b.cls || ''}`} onClick={() => press(b)} autoFocus={i === m.buttons.length - 1}>
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {dr && (
        <div id="drawer" className="drawer" role="dialog" aria-modal="true" aria-labelledby="drTitle">
          <header>
            <h3 id="drTitle" style={{ margin: 0, fontSize: 15 }}>{dr.title}</h3>
            <button className="btn" id="drClose" onClick={() => sd(null)}>Close</button>
          </header>
          <div className="in" id="drBody">{dr.body}</div>
        </div>
      )}
      {lb && shot && (
        <div className="lb-bg" id="lb" role="dialog" aria-modal="true" aria-label="Screenshot" onClick={(e) => e.target === e.currentTarget && sl(null)}>
          <div className="lb">
            <div className="lb-head">
              <b id="lbCap">{shot.caption || ''}</b>
              <span className="grow" />
              <span className="hint" id="lbPos">{lb.shots.length > 1 ? `${lb.at + 1} / ${lb.shots.length}` : ''}</span>
              <a className="btn sm" id="lbOpen" target="_blank" rel="noopener" href={shot.src}>Open full size</a>
              <button className="btn sm" id="lbClose" aria-label="Close" onClick={() => sl(null)}>&#10005; Close</button>
            </div>
            <div className="lb-body">
              <button className="lb-nav" id="lbPrev" aria-label="Previous screenshot" disabled={lb.at === 0} onClick={() => sl({ ...lb, at: lb.at - 1 })}>&#8249;</button>
              <img id="lbImg" alt={shot.caption || ''} src={shot.src} />
              <button className="lb-nav" id="lbNext" aria-label="Next screenshot" disabled={lb.at >= lb.shots.length - 1} onClick={() => sl({ ...lb, at: lb.at + 1 })}>&#8250;</button>
            </div>
          </div>
        </div>
      )}
      <div id="toast" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">{t.text}</div>
        ))}
      </div>
    </>
  )
}
