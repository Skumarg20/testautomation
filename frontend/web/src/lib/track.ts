/* The tracker: what the QA did and what the Studio answered, for finding real problems found while testing by
   hand (same events as the old page). Typed text and passwords are never kept: for typing only the box and the
   number of characters. Sent to the server in small batches (POST api/track). */
import { url } from './api'

type Ev = Record<string, unknown>
const TRK: { q: Ev[]; on: boolean; context: () => Ev } = { q: [], on: true, context: () => ({}) }

/** A screen can add context to every event (the Record screen adds stage, job, company, trade). */
export function setTrackContext(fn: () => Ev) {
  TRK.context = fn
}

export function track(type: string, data?: Ev) {
  if (!TRK.on) return
  const view = (location.hash || '#home').slice(1).split('=')[0]
  const e: Ev = { type, at: new Date().toTimeString().slice(0, 8), view, ...(view === 'record' ? TRK.context() : {}), ...(data || {}) }
  TRK.q.push(e)
  if (TRK.q.length > 400) TRK.q.splice(0, TRK.q.length - 400)
}

export function tradeOf(co: string) {
  // 'QA GST Chemist' -> 'Chemist (GST)', 'QA Billing General' -> 'Billing General'
  const c = String(co).replace(/^QA\s+/i, '').trim()
  const gst = /^GST\s+/i.test(c)
  return c.replace(/^GST\s+/i, '') + (gst ? ' (GST)' : '')
}

export async function trackFlush(beacon = false) {
  const batch = TRK.q.splice(0, 200)
  if (!batch.length) return
  try {
    await fetch(url('api/track'), { method: 'POST', keepalive: beacon, headers: { 'Content-Type': 'application/json', 'X-Studio': '1' }, body: JSON.stringify({ events: batch }) })
  } catch {
    TRK.q.unshift(...batch)
  }
}

let started = false
/** Starts the batch sender and the page-wide click / change / error listeners (once). */
export function startTracker() {
  if (started) return
  started = true
  setInterval(() => void trackFlush(false), 5000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void trackFlush(true)
  })
  window.addEventListener('pagehide', () => void trackFlush(true))
  const label = (el: Element) =>
    (el.getAttribute('aria-label') || el.textContent || (el as HTMLInputElement).value || (el as HTMLElement).title || '').replace(/\s+/g, ' ').trim().slice(0, 80)
  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element)?.closest?.('button, a, [data-v], .nav, .tc, .cs-case, tr.click, summary, label.opt, [role=radio], [data-qfix], [data-livefix]')
      if (!el || el.closest('#trkBox')) return
      track('click', { what: label(el), id: el.id || '', on: el.closest('[id]')?.id || '' })
    },
    true,
  )
  document.addEventListener(
    'change',
    (e) => {
      const el = e.target as HTMLInputElement | HTMLSelectElement
      if (!el?.matches || el.closest('#trkBox')) return
      if (el instanceof HTMLSelectElement) track('choose', { box: el.id || el.name || '', value: el.options[el.selectedIndex]?.text || '' })
      else if (el.matches('input[type=checkbox], input[type=radio]')) track('tick', { box: el.id || el.name || '', checked: (el as HTMLInputElement).checked })
      else if (el.matches('input, textarea')) track('typed', { box: el.id || el.name || '', chars: String(el.value || '').length, lines: String(el.value || '').split('\n').length })
    },
    true,
  )
  window.addEventListener('error', (e) => track('page error', { message: String(e.message || '').slice(0, 300), where: `${(e.filename || '').split('/').pop()}:${e.lineno || ''}`, problem: true }))
  window.addEventListener('unhandledrejection', (e) => track('page error', { message: String(e.reason?.message || e.reason || '').slice(0, 300), problem: true }))
}
