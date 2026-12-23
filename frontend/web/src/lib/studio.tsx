/* Shared Studio state (the old page's ST / AUTH / me / TESTS / go()), as one React context.
   - auth: api/auth/state (team mode: the logged-in user; local mode: server=false)
   - st:   api/state (env, modules, users, ai, memory, kpis, qa_companies, feedback_open, ...)
   - tests: api/tests (the list every screen shares)
   - go(view, payload): hash navigation (#home, #cases, ...); payload is handed to the screen that opens. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from './api'
import { toast } from './ui'

export type View = 'home' | 'cases' | 'record' | 'write' | 'run' | 'report' | 'learn' | 'feedback' | 'team' | 'settings'
export const VIEWS: View[] = ['home', 'cases', 'record', 'write', 'run', 'report', 'learn', 'feedback', 'team', 'settings']
export const ADMIN_VIEWS: View[] = ['learn', 'team']

export type User = { name: string; username: string; role: 'qa' | 'admin'; mb_user?: string; mb_url?: string; has_mb_password?: boolean }
export type Auth = { server: boolean; user: User | null; local?: boolean; remote_record?: boolean }
/* api/state: kept loose on purpose (the server adds fields over time); screens read what they need. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type StudioState = Record<string, any> & {
  env?: { app_url?: string; company?: string; own_url?: boolean }
  modules?: string[]
  users?: string[]
  ai?: { used?: number; limit?: number }
  memory?: { fields?: number; screens?: number; learned_on?: string; trade?: string }
  kpis?: { tests?: number; testers?: number; runs?: number; pass_rate?: number | null }
  qa_companies?: string[]
  feedback_open?: number
  server?: boolean
  me?: { name: string }
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TestRow = Record<string, any> & { id: string; name?: string; module?: string }

type Ctx = {
  auth: Auth
  setAuth: (a: Auth) => void
  isAdmin: boolean
  st: StudioState
  refreshState: () => Promise<StudioState>
  tests: TestRow[]
  loadTests: () => Promise<TestRow[]>
  me: string
  setMe: (m: string) => void
  view: View
  payload: unknown
  go: (v: View, payload?: unknown) => void
  allModules: (extra?: string[]) => string[]
  envText: () => string
}
const StudioCtx = createContext<Ctx | null>(null)

export function useStudio(): Ctx {
  const c = useContext(StudioCtx)
  if (!c) throw new Error('useStudio outside <StudioProvider>')
  return c
}

function viewFromHash(): View {
  const v = (location.hash || '#home').slice(1).split(/[=?&]/)[0] as View
  return VIEWS.includes(v) ? v : 'home'
}

export function StudioProvider({ auth: auth0, children }: { auth: Auth; children: ReactNode }) {
  const [auth, setAuth] = useState<Auth>(auth0)
  const [st, setSt] = useState<StudioState>({})
  const [tests, setTests] = useState<TestRow[]>([])
  const [me, setMeState] = useState<string>(() => {
    try {
      return localStorage.getItem('ts_me') || ''
    } catch {
      return ''
    }
  })
  const isAdmin = !auth.server || auth.user?.role === 'admin'
  const [view, setView] = useState<View>(() => {
    const v = viewFromHash()
    return ADMIN_VIEWS.includes(v) && !isAdmin ? 'home' : v
  })
  /* a new object on every go(), so a screen that is already open still sees a new payload (effect keyed on it) */
  const [payload, setPayload] = useState<unknown>(null)

  const go = useCallback(
    (v: View, payload?: unknown) => {
      if (!VIEWS.includes(v) || (ADMIN_VIEWS.includes(v) && !isAdmin)) v = 'home'
      setPayload(payload === undefined || payload === null ? null : typeof payload === 'object' ? { ...(payload as object) } : payload)
      if (location.hash.slice(1).split(/[=?&]/)[0] !== v) {
        try {
          history.pushState({ v }, '', '#' + v)
        } catch {
          /* file:// */
        }
      }
      setView(v)
      window.scrollTo(0, 0)
    },
    [isAdmin],
  )
  useEffect(() => {
    const onPop = () => {
      setPayload(null)
      const v = viewFromHash()
      setView(ADMIN_VIEWS.includes(v) && !isAdmin ? 'home' : v)
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener('hashchange', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('hashchange', onPop)
    }
  }, [isAdmin])

  const refreshState = useCallback(async () => {
    try {
      const s = await api<StudioState>('api/state')
      setSt(s)
      if (s.server && s.me) setMeState(s.me.name)
      else setMeState((m) => m || (s.users || [])[0] || '')
      return s
    } catch (e) {
      toast((e as Error).message)
      return st
    }
  }, [st])
  const loadTests = useCallback(async () => {
    try {
      const t = (await api<{ tests: TestRow[] }>('api/tests')).tests || []
      setTests(t)
      return t
    } catch (e) {
      toast((e as Error).message)
      return tests
    }
  }, [tests])
  const setMe = useCallback((m: string) => {
    setMeState(m)
    try {
      localStorage.setItem('ts_me', m)
    } catch {
      /* storage blocked */
    }
  }, [])
  useEffect(() => {
    if (auth.server && auth.user) setMeState(auth.user.name)
  }, [auth])
  useEffect(() => {
    void refreshState()
    void loadTests()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value = useMemo<Ctx>(
    () => ({
      auth,
      setAuth,
      isAdmin,
      st,
      refreshState,
      tests,
      loadTests,
      me,
      setMe,
      view,
      payload,
      go,
      allModules: (extra: string[] = []) => {
        const m = new Set([...(st.modules || []), ...tests.map((t) => t.module).filter(Boolean), ...extra.filter(Boolean)] as string[])
        return m.size ? [...m] : ['General']
      },
      envText: () => {
        const e = st.env || {}
        return `${String(e.app_url || 'no URL set').replace(/^https?:\/\//, '')} · ${String(e.company || 'no company').split(' (')[0]}`
      },
    }),
    [auth, isAdmin, st, refreshState, tests, loadTests, me, setMe, view, payload, go],
  )
  return <StudioCtx.Provider value={value}>{children}</StudioCtx.Provider>
}
