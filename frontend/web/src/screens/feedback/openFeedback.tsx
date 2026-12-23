/* "Report a problem" form (old page: #fbModal, openFeedback(ctx), FB_KINDS, FB_TITLE, FB_PLACE_KIND).
   Any screen calls openFeedback({place, test, run, step, error, context, kind}). <FeedbackHost/> is mounted once in App.
   OWNER: the Feedback screen work (fills FeedbackHost). Contract below must stay the same.
   Also here (old page, same section): the known issues per test (api/feedback/known: loadKnown, useKnown) and the
   page-wide [data-fb] / [data-fbgo] click handling, so a screen may still render <button data-fb='{"place":"run"}'>. */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { api } from '../../lib/api'
import { useStudio } from '../../lib/studio'
import { closeDrawer, toast } from '../../lib/ui'

export type FeedbackCtx = {
  place?: string
  kind?: string
  test?: string
  run?: string
  step?: string
  error?: string
  context?: Record<string, string>
}
let opener: ((ctx: FeedbackCtx) => void) | null = null
export function registerFeedback(fn: ((ctx: FeedbackCtx) => void) | null) {
  opener = fn
}
export function openFeedback(ctx: FeedbackCtx = {}) {
  opener?.(ctx)
}

export const FB_KINDS: Record<string, string> = {
  app_bug: 'App bug (MargBooks itself is wrong)',
  test_wrong: 'Test case is wrong (steps or expected result)',
  studio: 'Studio / runner problem (the test is right, the tool failed)',
  data: 'Test data or company setup (stock, setting, party…)',
  login: 'Login or access problem',
  idea: 'Suggestion or new feature',
}
export const FB_PLACE_KIND: Record<string, string> = { run: 'studio', report: 'studio', case: 'test_wrong', replay: 'studio', verify: 'studio', write: 'studio', login: 'login', general: 'studio' }
export const FB_TITLE: Record<string, string> = {
  run: 'Report a problem with this run',
  report: 'Report a problem with this run',
  case: 'Report a problem with this test case',
  replay: 'Report a replay problem',
  verify: 'This suggestion is wrong',
  write: 'The Studio does not understand this line',
  login: 'Report a login problem',
  general: 'Give feedback',
}

/* ---- known issues (open feedback per test id) ---- */
export type Known = Record<string, { n: number; last: string }>
let KNOWN: Known = {}
const knownSubs = new Set<() => void>()
export async function loadKnown(): Promise<Known> {
  try {
    KNOWN = (await api<{ known?: Known }>('api/feedback/known')).known || {}
    knownSubs.forEach((f) => f())
  } catch {
    /* keep the last one */
  }
  return KNOWN
}
export const getKnown = () => KNOWN
export function useKnown(): Known {
  return useSyncExternalStore((f) => (knownSubs.add(f), () => knownSubs.delete(f)), () => KNOWN)
}

/* ---- "a feedback was sent / changed" (the Feedback screen redraws its list) ---- */
const sentSubs = new Set<() => void>()
export function onFeedbackSent(fn: () => void): () => void {
  sentSubs.add(fn)
  return () => sentSubs.delete(fn)
}

type Open = FeedbackCtx & { place: string }

export function FeedbackHost() {
  const { envText, me, refreshState, go } = useStudio()
  const [fb, setFb] = useState<Open | null>(null)
  const [kind, setKind] = useState('studio')
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const ta = useRef<HTMLTextAreaElement>(null)

  const open = useCallback((ctx: FeedbackCtx) => {
    const f: Open = { ...ctx, place: ctx.place || 'general' }
    setFb(f)
    setKind(ctx.kind || FB_PLACE_KIND[f.place] || 'studio')
    setText('')
    setErr('')
  }, [])
  useEffect(() => {
    registerFeedback(open)
    void loadKnown()
    return () => registerFeedback(null)
  }, [open])
  useEffect(() => {
    if (!fb) return
    const t = setTimeout(() => ta.current?.focus(), 30)
    return () => clearTimeout(t)
  }, [fb])

  // every "Report a problem" button rendered as data-fb='{...}' on any screen, and "See Feedback" links (data-fbgo)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null
      const gf = t?.closest?.('[data-fbgo]')
      if (gf) {
        e.preventDefault()
        e.stopPropagation()
        closeDrawer()
        go('feedback')
        return
      }
      const el = t?.closest?.('[data-fb]')
      if (!el) return
      e.preventDefault()
      e.stopPropagation()
      let c: FeedbackCtx = {}
      try {
        c = JSON.parse(el.getAttribute('data-fb') || '{}')
      } catch {
        /* plain feedback */
      }
      open(c)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [go, open])

  const send = async () => {
    if (!fb) return
    const t = text.trim()
    if (t.length < 5) {
      setErr('Write a few words: what you did, what you saw, what you expected.')
      ta.current?.focus()
      return
    }
    if (busy) return
    setBusy(true)
    try {
      const r = await api<{ ref: string }>('api/feedback', {
        kind,
        place: fb.place,
        text: t,
        test: fb.test || '',
        run: fb.run || '',
        step: fb.step ? String(fb.step) : '',
        error: fb.error || '',
        context: { Screen: (location.hash || '#home').slice(1), ...(fb.context || {}) },
        who: me || 'Tester',
      })
      setFb(null)
      toast(`Thanks – ${r.ref} sent. Follow it under Feedback.`)
      await loadKnown()
      void refreshState()
      sentSubs.forEach((f) => f())
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!fb) return null
  const rows = ([['Test', fb.test], ['Run', fb.run], [fb.place === 'write' ? 'Line' : 'Step', fb.step], ['Error', fb.error], ...Object.entries(fb.context || {})] as [string, unknown][]).filter((r) => r[1])
  return (
    <div
      className="modal-bg"
      id="fbModal"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setFb(null)
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void send()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="fbTitle" style={{ width: 'min(620px,96vw)' }}>
        <h3 id="fbTitle">{FB_TITLE[fb.place] || 'Give feedback'}</h3>
        <p className="hint" style={{ marginTop: 0 }}>
          The admin sees this with the details below and replies under <b>Feedback</b>. Never write a password here.
        </p>
        <label className="f" htmlFor="fbKind">What kind of problem?</label>
        <select id="fbKind" className="inp" value={kind} onChange={(e) => setKind(e.target.value)}>
          {Object.entries(FB_KINDS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <div id="fbCtx" style={{ margin: '8px 0', fontSize: 12, maxHeight: 170, overflow: 'auto', background: '#F6F8FB', borderRadius: 8, padding: 8 }}>
          {rows.length > 0 && (
            <table className="kv" style={{ borderCollapse: 'collapse' }}>
              <tbody>
                {rows.map(([k, v], i) => (
                  <tr key={i}>
                    <td className="hint" style={{ padding: '2px 10px 2px 0', verticalAlign: 'top', whiteSpace: 'nowrap' }}>{k}</td>
                    <td style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{String(v).slice(0, 700)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="hint" style={{ marginTop: 4 }}>Sent with it: your name, the screen, {envText()}</div>
        </div>
        <label className="f" htmlFor="fbText">What happened? What did you expect?</label>
        <textarea
          id="fbText"
          ref={ta}
          className="inp"
          rows={5}
          maxLength={5000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Step 6 fails every time: the supplier balance is fixed in the test, but it changes after each run."
        />
        <p id="fbErr" style={{ color: 'var(--bad)', minHeight: '1.1em', margin: '4px 0 0' }}>{err}</p>
        <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <button className="btn" id="fbCancel" onClick={() => setFb(null)}>Cancel</button>
          <button className="btn p" id="fbSend" disabled={busy} onClick={() => void send()}>{busy ? 'Sending…' : 'Send feedback'}</button>
        </div>
      </div>
    </div>
  )
}
