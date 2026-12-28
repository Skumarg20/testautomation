/* Small helpers of Test cases (old page: isDraft, caseSrc/caseBy, the saved filters CS / saveCS). */
import { url } from '../../lib/api'
import type { TestRow } from '../../lib/studio'

/** a server path (api/...) from the old page's root, made to work from /new/ too */
export const abs = (u: string) => (/^(https?:|\/|data:|blob:)/.test(u) ? u : url(u))

/** no Studio steps to play (a draft, or a reviewed case that runs only its Playwright script: see t.ver.usable) */
export const isDraft = (t: TestRow) => !t.steps
export const caseBy = (t: TestRow): string => ((t.tags || []).includes('ai-script') && t.type === 'builtin' ? 'AI (Claude)' : t.author || 'Unknown')

export type Show = 'all' | 'usable' | 'auto' | 'draft' | 'needsfix'
export const SHOWS: Show[] = ['all', 'usable', 'auto', 'draft', 'needsfix']
/** Test cases' filters. auto: an ID the Studio searched for, not the QA. Kept while the app is open (like the old
 *  page's CS object) and saved in localStorage 'ts.cases' (never the auto search). */
export type CsState = { mod: string; show: Show; find: string; trade: string; by: string; rev: string; page: number; auto: string; group: 'module' | 'category'; cat: string }
export const CS: CsState = { mod: '*', show: 'all', find: '', trade: '', by: '', rev: '', page: 1, auto: '', group: 'module', cat: '*' }
/** who reviewed a case (its reviewer's e-mail, or the name when there is no e-mail); '' = not reviewed */
export const reviewerOf = (t: TestRow): string => (t.ver && (t.ver.reviewerEmail || t.ver.reviewedBy)) || ''
/** the reviewers in a list, for a filter: [key, label] sorted by label (label: "Name <e-mail>" from the server) */
export function reviewers(ts: TestRow[]): [string, string][] {
  const m = new Map<string, string>()
  ts.forEach((t) => { const k = reviewerOf(t); if (k && !m.has(k)) m.set(k, String(t.ver.reviewedBy || k)) })
  return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]))
}
/** A/B/C/D of the test value audit (api/tests row.cat; '' = not sorted: the audit found the case needs fixing first) */
export const CATEGORIES: [string, string, string][] = [
  ['A', 'Core business', 'Money, stock and tax results: bills, vouchers, GST, stock. Core regression suite.'],
  ['B', 'Validation', 'Rules that stop wrong entries: mandatory fields, limits, warnings.'],
  ['C', 'Feature', 'Other features and settings that change how the app works.'],
  ['D', 'Screen check', 'A screen, button or column is there: quick smoke checks.'],
  ['', 'Not sorted', 'The audit found these need fixing first (no expected result or a wrong rule).'],
]
try {
  const s = JSON.parse(localStorage.getItem('ts.cases') || '{}')
  ;(['mod', 'show', 'trade', 'by', 'rev', 'find', 'group', 'cat'] as const).forEach((k) => {
    if (s[k] != null && s[k] !== '') (CS as Record<string, unknown>)[k] = s[k]
  })
  if (s.ver === 'usable' && CS.show === 'all') CS.show = 'usable'
  if (!SHOWS.includes(CS.show)) CS.show = 'all'
} catch {
  /* no storage: defaults */
}
export const autoFindOn = (c: CsState) => !!c.auto && c.find === c.auto
export function saveCS(c: CsState) {
  try {
    localStorage.setItem('ts.cases', JSON.stringify({ mod: c.mod, show: c.show, trade: c.trade, by: c.by, rev: c.rev, group: c.group, cat: c.cat, find: autoFindOn(c) ? '' : c.find }))
  } catch {
    /* ignore */
  }
}
