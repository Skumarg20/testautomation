/* Team screen, admins only (old page: #v-team, renderTeam, drawTeamFeed, renderDaily, drawDaily, dailyCsv, and the
   Users & access card: team/Users.tsx in team mode, the #usersLocal note in local mode). */
import { useCallback, useEffect, useRef, useState } from 'react'
import { api, enc } from '../lib/api'
import { useStudio } from '../lib/studio'
import { downloadCsv } from './feedback/csv'
import Users from './team/Users'

const ROLE_NAME: Record<string, string> = { qa: 'QA', admin: 'Admin' }
const pct = (v: unknown) => (v == null ? '—' : v + '%')
const Bar = ({ v, cls = 'var(--ok)' }: { v: number; cls?: string }) => (
  <div className="prog" style={{ height: 8 }}>
    <i style={{ width: `${Math.max(0, Math.min(100, v || 0))}%`, background: cls }} />
  </div>
)
const isoDay = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmt = (s: string) => {
  const [y, m, dd] = String(s).split('-')
  return `${dd}-${MON[+m - 1]}-${y}`
}
const nIN = (v: unknown) => Number(v || 0).toLocaleString('en-IN')

/* server replies (api/team, api/team/daily): kept loose */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Record<string, any>
type DailyRow = Any & { date: string; person: string; tests_made: string[]; tests_run: string[] }
type Daily = { from: string; to: string; people: string[]; rows: DailyRow[] }
type FailTest = { test: string; name: string; runs: number; failed: number; last: string; last_run: string }

export default function Team() {
  const { auth, isAdmin, go } = useStudio()
  const [days, setDays] = useState('7')
  const [team, setTeam] = useState<Any | null>(null)
  const [teamErr, setTeamErr] = useState('')
  const [who, setWho] = useState('')
  const [usersReload, setUsersReload] = useState(0)
  const feed = useRef<HTMLUListElement>(null)

  const [daily, setDaily] = useState<Daily | null>(null)
  const [dyErr, setDyErr] = useState('')
  const [dyFrom, setDyFrom] = useState(() => isoDay(new Date(Date.now() - 6 * 86400000)))
  const [dyTo, setDyTo] = useState(() => isoDay(new Date()))
  const [dyWho, setDyWho] = useState('')

  const renderDaily = useCallback(async (from: string, to: string) => {
    try {
      const d = await api<Daily>(`api/team/daily?from=${enc(from)}&to=${enc(to)}`)
      setDaily(d)
      setDyErr('')
      setDyFrom(d.from)
      setDyWho((w) => (d.people.includes(w) ? w : ''))
      setDyTo(d.to)
    } catch (e) {
      setDyErr((e as Error).message)
    }
  }, [])
  const renderTeam = useCallback(async (dd: string) => {
    try {
      setTeam(await api('api/team?days=' + enc(dd)))
      setTeamErr('')
    } catch (e) {
      setTeamErr((e as Error).message)
    }
  }, [])
  useEffect(() => {
    void renderTeam(days)
  }, [days, renderTeam])
  useEffect(() => {
    void renderDaily(dyFrom, dyTo) // the daily report loads with the Team screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const k: Any = team?.kpis || {}
  const people: Any[] = team?.people || []
  const activity: Any[] = team?.activity || []
  const feedPeople = [...new Set(activity.map((a) => a.who).filter(Boolean) as string[])].sort()
  if (who && !feedPeople.includes(who)) feedPeople.push(who)
  const sides: Any[] = team?.failures?.by_side || []
  const total = sides.reduce((a, s) => a + s.count, 0)
  const openRun = (id: string) => go('report', { open: id })

  const testRows = (list: FailTest[]) =>
    list.length ? (
      <table className="tb">
        <tbody>
          <tr><th>Test</th><th>Runs</th><th>Failed</th><th>Last</th></tr>
          {list.map((x, i) => (
            <tr key={i}>
              <td>
                <a href="#report" onClick={(e) => { e.preventDefault(); openRun(x.last_run) }}>{x.test}</a>
                <br />
                <span className="hint">{String(x.name).slice(0, 70)}</span>
              </td>
              <td>{x.runs}</td>
              <td>{x.failed}</td>
              <td>{x.last}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : (
      <p className="hint">None.</p>
    )

  const dRows = (daily?.rows || []).filter((r) => !dyWho || r.person === dyWho)
  const sum = (key: string) => dRows.reduce((a, r) => a + (r[key] || 0), 0)
  const dDays = new Set(dRows.map((r) => r.date)).size
  const dailyCsv = () => {
    const rows: unknown[][] = [['Date', 'QA', 'Role', 'Recorded', 'Wrote', 'Scripts', 'Runs', 'Passed', 'Failed', 'Other', 'Pass rate %', 'Feedback', 'First action', 'Last action', 'Tests made', 'Tests run']]
    for (const r of dRows) rows.push([r.date, r.person, r.role, r.recorded, r.written, r.scripts, r.runs, r.passed, r.failed, r.other, r.pass_rate ?? '', r.feedback, r.first, r.last, r.tests_made.join(' '), r.tests_run.join(' ')])
    downloadCsv(rows, `qa-daily-report-${daily?.from}-to-${daily?.to}.csv`)
  }
  let lastDate = ''
  const icon: Record<string, string> = { run: '▶', test: '✎', feedback: '⚑', script_written: '‹/›' }
  const feedList = activity.filter((a) => !who || a.who === who)

  return (
    <>
      <div className="ph">
        <div>
          <h1>Team</h1>
          <p>Who wrote, recorded and ran what, how much of the app is covered, what fails and why, and the feedback the team gave.</p>
        </div>
        <span className="sp" />
        <select id="tmDays" className="inp" style={{ width: 170 }} aria-label="Period" value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="1">Today</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="">All time</option>
        </select>
        <button className="btn" id="tmRefresh" onClick={() => { void renderTeam(days); void renderDaily(dyFrom, dyTo); setUsersReload((n) => n + 1) }}>Refresh</button>
      </div>
      <div className="kpis" id="tmKpis">
        {teamErr ? (
          <div className="tc-empty">{teamErr}</div>
        ) : (
          team &&
          ([
            [`${k.coverage}%`, `covered · ${nIN(k.covered)} of ${nIN(k.cases)} test cases`],
            [k.automated, 'with Studio steps'],
            [k.scripts, 'with a Python script'],
            [k.new_tests, 'tests written / recorded'],
            [k.runs, 'runs'],
            [pct(k.pass_rate), `pass rate · ${k.passed} passed, ${k.failed} failed`],
            [k.flaky, 'flaky tests'],
            [k.feedback_open, `open feedback · ${k.feedback_new} new`],
            [k.active_qas, `active people${k.accounts ? ' · ' + k.accounts + ' accounts' : ''}`],
          ] as [unknown, string][]).map(([b, s], i) => (
            <div className="kpi" key={i}><b>{String(b ?? '')}</b><span>{s}</span></div>
          ))
        )}
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>People <span className="hint" id="tmPeopleHint">{team ? (team.since ? `since ${team.since}` : 'all time') : ''}</span></h2>
        <div style={{ overflow: 'auto' }}>
          <table className="tb" id="tmPeople">
            <thead>
              <tr>
                <th>Name</th><th>Role</th><th title="Written in plain English (Write)">Wrote</th><th>Recorded</th><th title="Python scripts written with “Write as a script”">Scripts</th><th>Runs</th><th>Pass / Fail</th><th>Pass rate</th><th>Feedback (open)</th><th>Last active</th><th>Last login</th><th title="Own MargBooks login saved (team mode)">MB login</th>
              </tr>
            </thead>
            <tbody>
              {team &&
                (people.length ? (
                  people.map((p) => (
                    <tr
                      key={p.name}
                      data-tmwho={p.name}
                      style={{ cursor: 'pointer' }}
                      title={`Show ${p.name}'s activity`}
                      onClick={() => {
                        setWho(p.name)
                        feed.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                      }}
                    >
                      <td><b>{p.name}</b>{p.disabled && <> <span className="tag t-mute">disabled</span></>}</td>
                      <td>{ROLE_NAME[p.role] || p.role || '—'}</td>
                      <td>{p.tests_written}</td>
                      <td>{p.tests_recorded}</td>
                      <td>{p.scripts_written}</td>
                      <td>{p.runs}</td>
                      <td><span style={{ color: 'var(--ok)' }}>{p.passed}</span> / <span style={{ color: 'var(--bad)' }}>{p.failed}</span></td>
                      <td>{pct(p.pass_rate)}</td>
                      <td>{p.feedback}{p.feedback_open ? <> <span className="tag t-warn">{p.feedback_open} open</span></> : null}</td>
                      <td className="hint">{p.last_active || '—'}</td>
                      <td className="hint">{p.last_login || '—'}</td>
                      <td>{p.mb_login == null ? '—' : p.mb_login ? '✓' : <span className="tag t-warn">missing</span>}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={12} className="hint">Nobody did anything in this period.</td></tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card" style={{ marginTop: 12 }} id="dailyCard">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <h2 className="grow" style={{ margin: 0 }}>Daily report <span className="hint">what each QA did, day by day</span></h2>
          <label className="hint" htmlFor="dyFrom">From</label>
          <input id="dyFrom" type="date" className="inp" style={{ width: 150 }} value={dyFrom} onChange={(e) => { setDyFrom(e.target.value); void renderDaily(e.target.value, dyTo) }} />
          <label className="hint" htmlFor="dyTo">To</label>
          <input id="dyTo" type="date" className="inp" style={{ width: 150 }} value={dyTo} onChange={(e) => { setDyTo(e.target.value); void renderDaily(dyFrom, e.target.value) }} />
          <select id="dyWho" className="inp" style={{ width: 180 }} aria-label="QA" value={dyWho} onChange={(e) => setDyWho(e.target.value)}>
            <option value="">All QAs</option>
            {(daily?.people || []).map((p) => <option key={p}>{p}</option>)}
          </select>
          <button className="btn" id="dyCsv" onClick={dailyCsv}>Download CSV</button>
        </div>
        <p className="hint" id="dyLine" style={{ margin: '6px 0 8px' }}>
          {dyErr ||
            (daily &&
              (dRows.length
                ? `${fmt(daily.from)} to ${fmt(daily.to)}: ${dDays} day${dDays === 1 ? '' : 's'} with activity · ${sum('recorded')} recorded · ${sum('written')} written · ${sum('runs')} runs (${sum('passed')} passed, ${sum('failed')} failed) · ${sum('feedback')} feedback`
                : `Nothing was done between ${fmt(daily.from)} and ${fmt(daily.to)}${dyWho ? ' by ' + dyWho : ''}.`))}
        </p>
        <div style={{ overflow: 'auto', maxHeight: 620 }}>
          <table className="tb" id="dyTable">
            <thead>
              <tr>
                <th>Date</th><th>QA</th><th>Recorded</th><th>Wrote</th><th title="Python scripts written with Write as a script">Scripts</th><th>Runs</th><th>Passed</th><th>Failed</th><th>Pass rate</th><th>Feedback</th><th title="First and last action of the day">Active</th><th>Tests made / run</th>
              </tr>
            </thead>
            <tbody>
              {daily &&
                (dRows.length ? (
                  dRows.map((r, i) => {
                    const first = r.date !== lastDate
                    lastDate = r.date
                    return (
                      <tr key={i} style={first ? { borderTop: '2px solid var(--line, #D0D7E2)' } : undefined}>
                        <td>{first ? <b>{fmt(r.date)}</b> : ''}</td>
                        <td>{r.person}</td>
                        <td>{r.recorded || ''}</td>
                        <td>{r.written || ''}</td>
                        <td>{r.scripts || ''}</td>
                        <td>{r.runs || ''}</td>
                        <td>{r.passed || ''}</td>
                        <td>{r.failed ? <b style={{ color: 'var(--bad)' }}>{r.failed}</b> : ''}</td>
                        <td>{pct(r.pass_rate)}</td>
                        <td>{r.feedback || ''}</td>
                        <td>{r.first}{r.last !== r.first ? '–' + r.last : ''}</td>
                        <td>
                          {r.tests_made.map((x, j) => <span key={'m' + j}><span className="tag t-ink" title="made">{x}</span> </span>)}
                          {r.tests_run.slice(0, 12).map((x, j) => <span key={'r' + j}><span className="tag t-mute" title="run">{x}</span> </span>)}
                          {r.tests_run.length > 12 && <span className="hint">+{r.tests_run.length - 12} more</span>}
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr><td colSpan={12} className="hint">No activity in this period.</td></tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      {auth.server ? (
        isAdmin && <Users reload={usersReload} onChanged={() => void renderTeam(days)} />
      ) : (
        <div className="card" id="usersLocal" style={{ marginTop: 12 }}>
          <h2 style={{ marginTop: 0 }}>Users &amp; access</h2>
          <p className="hint" style={{ margin: 0 }}>
            This Studio runs for one PC (studio.bat), so there are no logins. To give the QA team access with their own logins and roles (admin / qa), start it with <b>studio-server.bat</b>; users are then managed here (backend/ui_studio/DEPLOY.md).
          </p>
        </div>
      )}
      <div className="card" style={{ marginTop: 12 }}>
        <h2 style={{ marginTop: 0 }}>Coverage by module</h2>
        <div style={{ overflow: 'auto' }}>
          <table className="tb" id="tmModules">
            <thead>
              <tr><th>Module</th><th>Test cases</th><th>Covered</th><th style={{ minWidth: 160 }}>Coverage</th><th>Studio steps</th><th>Python scripts</th><th>Never run</th><th>Last run: pass / fail</th></tr>
            </thead>
            <tbody>
              {(team?.modules || []).map((m: Any) => (
                <tr key={m.module}>
                  <td><b>{m.module}</b></td>
                  <td>{m.total}</td>
                  <td>{m.covered}</td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <span style={{ width: 36 }}>{m.coverage}%</span>
                      <span className="grow"><Bar v={m.coverage} cls={m.coverage >= 60 ? 'var(--ok)' : m.coverage >= 25 ? 'var(--warn)' : 'var(--bad)'} /></span>
                    </div>
                  </td>
                  <td>{m.automated}</td>
                  <td>{m.scripts}</td>
                  <td>{m.never_run ? <span className="tag t-warn">{m.never_run}</span> : '0'}</td>
                  <td><span style={{ color: 'var(--ok)' }}>{m.last_pass}</span> / <span style={{ color: 'var(--bad)' }}>{m.last_fail}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="two" style={{ marginTop: 12 }}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Why tests failed</h2>
          <div id="tmSides">
            {team &&
              (total ? (
                sides.map((s, i) => (
                  <div key={i} style={{ margin: '6px 0' }}>
                    <div className="row"><span className="grow">{s.label}</span><b>{s.count}</b></div>
                    <Bar v={Math.round((s.count / total) * 100)} cls={s.side === 'app' ? 'var(--bad)' : s.side === 'test' ? 'var(--warn)' : 'var(--ink)'} />
                  </div>
                ))
              ) : (
                <p className="hint">No failures in this period.</p>
              ))}
          </div>
          <h3 style={{ fontSize: 13, marginTop: 14 }}>Most failed tests</h3>
          <div id="tmMostFailed">{team && testRows(team.failures?.most_failed || [])}</div>
          <h3 style={{ fontSize: 13, marginTop: 14 }}>Flaky tests <span className="hint">(passed and failed in this period)</span></h3>
          <div id="tmFlaky">{team && testRows(team.failures?.flaky || [])}</div>
        </div>
        <div className="card">
          <div className="row">
            <h2 className="grow" style={{ margin: 0 }}>Activity</h2>
            <select id="tmWho" className="inp" style={{ width: 180 }} aria-label="Person" value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="">Everyone</option>
              {feedPeople.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <ul className="steps" id="tmFeed" ref={feed} style={{ maxHeight: 620, overflow: 'auto' }}>
            {team &&
              (feedList.length ? (
                feedList.map((a, i) => (
                  <li key={i}>
                    <span className="ic">{icon[a.kind] || '·'}</span>
                    <span>
                      <b>{a.who || 'Unknown'}</b> {a.what}
                      {a.detail && <> <span className="hint">· {String(a.detail).slice(0, 80)}</span></>}
                      {a.kind === 'run' && <> <a href="#report" onClick={(e) => { e.preventDefault(); openRun(a.ref) }}>{a.ref}</a></>}
                    </span>
                    <span className="hint">{a.at}</span>
                  </li>
                ))
              ) : (
                <li><span className="ic">·</span><span className="hint">No activity in this period.</span></li>
              ))}
          </ul>
        </div>
      </div>
    </>
  )
}
