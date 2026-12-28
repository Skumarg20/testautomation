/* Users & access (team mode, admins; old page: renderUsers, usersClick, usersRole, addUser, shareAccess, copyText,
   renderMail, saveMail, testMail). On the Team screen; in local mode (studio.bat) only the #usersLocal note shows. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { useStudio } from '../../lib/studio'
import { modal, toast } from '../../lib/ui'

type UserRow = {
  username: string
  name?: string
  role: 'qa' | 'admin'
  disabled?: boolean
  invite_open?: boolean
  reset_asked?: { at?: number; mail_error?: string } | null
  mb_user?: string
  last_login?: number | string
}
type Mail = { ready?: boolean; host?: string; port?: number | string; security?: string; user?: string; sender?: string; studio_url?: string; report_cc?: string; password_set?: boolean }
type Access = { user?: { name?: string; username?: string }; invite_url: string; login_url: string; expires_hours: number | string }

/** Copies text; when the clipboard is blocked (plain http), selects the given box and uses execCommand like the old page. */
export async function copyText(text: string, box?: HTMLTextAreaElement | null, noted?: () => void) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    if (box) {
      box.focus()
      box.select()
      document.execCommand('copy')
    }
  }
  noted?.()
  toast('Copied.')
}

function ShareBody({ msg, link, hours, hook }: { msg: string; link: string; hours: string | number; hook: { ta: HTMLTextAreaElement | null; noted: () => void } }) {
  const [note, setNote] = useState('')
  const ta = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    hook.ta = ta.current
    hook.noted = () => setNote('Copied ✓')
  }, [hook])
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>
        Copy it and send it on WhatsApp, Teams or e-mail. The link works once and expires in {hours} hours; Reset password makes a new one.
      </p>
      <textarea id="shareMsg" ref={ta} className="inp mono" rows={14} readOnly style={{ width: '100%', fontSize: 12.5 }} value={msg} />
      <div className="row" style={{ gap: 6, marginTop: 8 }}>
        <button className="btn" type="button" id="copyLink" onClick={() => void copyText(link, ta.current, () => setNote('Copied ✓'))}>Copy link only</button>
        <span className="hint" id="copyNote">{note}</span>
      </div>
    </>
  )
}

/* the message an admin sends a person: where to log in, their e-mail, the one-time "set your password" link */
function shareAccess(r: Access, pw: string, why: 'added' | 'reset') {
  const u = r.user || {}
  const first = String(u.name || '').split(' ')[0] || 'there'
  const msg =
    `Hi ${first},\n\n${why === 'added' ? 'Your MargBooks Test Studio account is ready.' : 'Here is a link to set a new Test Studio password.'}\n\n` +
    `1. Set your password (link works once, for ${r.expires_hours} hours):\n${r.invite_url}\n\n` +
    `2. Then log in at ${r.login_url}\n   E-mail: ${u.username}` +
    (pw ? `\n   (or with the password your admin tells you separately)` : '') +
    `\n\n3. After the first login, add your own MargBooks login in Settings > My MargBooks login.`
  const hook: { ta: HTMLTextAreaElement | null; noted: () => void } = { ta: null, noted: () => {} }
  modal({
    title: why === 'added' ? `Send this to ${u.name || u.username}` : `New password link for ${u.name || u.username}`,
    body: <ShareBody msg={msg} link={r.invite_url} hours={r.expires_hours} hook={hook} />,
    buttons: [{ label: 'Close' }, { label: 'Copy message', cls: 'p', keep: true, fn: () => copyText(msg, hook.ta, hook.noted) }],
  })
}

const when = (v: unknown) => {
  const n = Number(v)
  return n ? new Date(n * 1000).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
}
const ini = (u: UserRow) => String(u.name || u.username).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

export default function Users({ reload, onChanged }: { reload: number; onChanged?: () => void }) {
  const { auth } = useStudio()
  const [users, setUsers] = useState<UserRow[] | null>(null)
  const [err, setErr] = useState('')
  const [mail, setMail] = useState<Mail>({})
  const [adding, setAdding] = useState(false)
  const [nu, setNu] = useState({ user: '', name: '', pass: '', role: 'qa' })
  const nuUser = useRef<HTMLInputElement>(null)
  // the mail form: filled once (do not overwrite what the admin is typing), again after Save
  const mailDone = useRef(false)
  const [mf, setMf] = useState({ host: '', port: '587', security: 'starttls', user: '', password: '', sender: '', studio_url: '', report_cc: '' })
  const [mailMsg, setMailMsg] = useState<{ text: string; color: string }>({ text: '', color: '' })

  const fillMail = useCallback((m: Mail) => {
    setMail(m)
    if (mailDone.current) return
    mailDone.current = true
    setMf({
      host: m.host || '',
      port: String(m.port || 587),
      security: m.security || 'starttls',
      user: m.user || '',
      password: '',
      sender: m.sender || '',
      studio_url: m.studio_url || location.origin + location.pathname.replace(/\/[^/]*$/, ''),
      report_cc: m.report_cc || '',
    })
  }, [])

  const load = useCallback(async () => {
    try {
      const d = await api<{ users: UserRow[]; mail?: Mail }>('api/users')
      setUsers(d.users)
      setErr('')
      fillMail(d.mail || {})
    } catch (e) {
      setErr((e as Error).message)
    }
  }, [fillMail])
  useEffect(() => {
    void load()
  }, [load, reload])
  useEffect(() => {
    if (adding) nuUser.current?.focus()
  }, [adding])

  const me = auth.user?.username
  const asked = (users || []).filter((u) => u.reset_asked && u.reset_asked.at && !u.disabled).length

  const changeEmail = async (username: string) => {
    const v = prompt(`New login e-mail for ${username}:`, username.includes('@') ? username : '')
    if (!v) return
    try {
      await api('api/users', { username, new_email: v.trim() })
      toast(`Login is now ${v.trim()}.` + (me === username ? ' Log in again with it.' : ''))
      if (me === username) {
        setTimeout(() => location.reload(), 1200)
        return
      }
      void load()
    } catch (er) {
      toast((er as Error).message)
    }
  }
  const reset = async (username: string) => {
    try {
      const r = await api<Access>('api/users', { username, invite: true })
      void load()
      shareAccess(r, '', 'reset')
    } catch (er) {
      toast((er as Error).message)
    }
  }
  const toggleOff = async (u: UserRow) => {
    const off = !u.disabled
    const doIt = async () => {
      try {
        await api('api/users', { username: u.username, disabled: off })
        void load()
        onChanged?.() // the people table above shows "disabled" too (27-Dec-2026 QA pass: it stayed after Enable)
      } catch (e2) {
        toast((e2 as Error).message)
      }
    }
    if (off)
      // Disable logs the person out at once (also mid-run): ask first
      modal({
        title: 'Disable ' + u.username + '?',
        body: <p>They are logged out at once and cannot log in until you press Enable. Their open "set your password" link stops working.</p>,
        buttons: [{ label: 'Cancel' }, { label: 'Disable', cls: 'r', fn: doIt }],
      })
    else await doIt()
  }
  const setRole = async (username: string, role: string) => {
    setUsers((l) => (l || []).map((x) => (x.username === username ? { ...x, role: role as UserRow['role'] } : x)))
    try {
      await api('api/users', { username, role })
      toast('Role changed.')
      onChanged?.()
    } catch (er) {
      toast((er as Error).message)
      void load()
    }
  }
  const addUser = async () => {
    const pw = nu.pass
    try {
      const r = await api<Access>('api/users', { create: true, username: nu.user.trim(), name: nu.name.trim(), password: pw, role: nu.role })
      setNu((x) => ({ ...x, user: '', name: '', pass: '' }))
      setAdding(false)
      void load()
      onChanged?.()
      shareAccess(r, pw, 'added')
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const saveMail = async (): Promise<boolean> => {
    try {
      const r = await api<{ mail: Mail }>('api/mail', { host: mf.host.trim(), port: mf.port, security: mf.security, user: mf.user.trim(), password: mf.password, sender: mf.sender.trim(), studio_url: mf.studio_url.trim(), report_cc: mf.report_cc.trim() })
      mailDone.current = false
      fillMail(r.mail)
      setMailMsg({ text: 'Saved.', color: 'var(--ok)' })
      return true
    } catch (e) {
      setMailMsg({ text: (e as Error).message, color: 'var(--bad)' })
      return false
    }
  }
  const testMail = async () => {
    if (!(await saveMail())) return
    setMailMsg({ text: 'Sending…', color: '' })
    try {
      const r = await api<{ to: string }>('api/mail/test', {})
      setMailMsg({ text: 'Sent to ' + r.to + '. Check the inbox (and spam).', color: 'var(--ok)' })
    } catch (e) {
      setMailMsg({ text: (e as Error).message, color: 'var(--bad)' })
    }
  }
  const m = (k: keyof typeof mf) => ({ value: mf[k], onChange: (e: { target: { value: string } }) => setMf((x) => ({ ...x, [k]: e.target.value })) })

  return (
    <div className="card" id="usersCard" style={{ marginTop: 12 }}>
      <div className="um-head">
        <h2>Users &amp; access</h2>
        <span className="um-count" id="umCount">
          {users ? `${users.length} ${users.length === 1 ? 'person' : 'people'}` + (asked ? ` · ${asked} asked for a new password` : '') : ''}
        </span>
        <span className="sp" style={{ flex: 1 }} />
        <button className="btn p" id="btnShowAddUser" onClick={() => setAdding(true)}>+ Add user</button>
      </div>
      <p className="hint" style={{ margin: '6px 0 0' }}>
        Only these people can open the Studio. They log in with their e-mail. When you add someone (or press Reset password) you get a message with a one-time <b>set your password</b> link to send them: nobody has to remember a password you typed. Disable stops a person at once; Enable gives access back.
      </p>
      <div className="um-roles">
        <div className="um-role"><b>QA</b>Write and record tests, run them, see reports, give feedback.</div>
        <div className="um-role"><b>Admin</b>Everything a QA does, plus this Team screen, users, Settings (environment, AI), Learn app and Python script editing.</div>
      </div>
      <div className="um-add" id="umAdd" hidden={!adding}>
        <div><label className="f" htmlFor="nuUser">E-mail (their login)</label><input id="nuUser" ref={nuUser} className="inp" type="email" placeholder="name@margerp.net" autoComplete="off" value={nu.user} onChange={(e) => setNu({ ...nu, user: e.target.value })} /></div>
        <div><label className="f" htmlFor="nuName">Full name</label><input id="nuName" className="inp" placeholder="Asha Verma" autoComplete="off" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} /></div>
        <div><label className="f" htmlFor="nuPass">Password <span className="hint">(optional)</span></label><input id="nuPass" className="inp" type="password" placeholder="empty: they set it from the link (best)" autoComplete="new-password" value={nu.pass} onChange={(e) => setNu({ ...nu, pass: e.target.value })} /></div>
        <div><label className="f" htmlFor="nuRole">Role</label><select id="nuRole" className="inp" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}><option value="qa">QA</option><option value="admin">Admin</option></select></div>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn" id="btnCancelAddUser" type="button" onClick={() => setAdding(false)}>Cancel</button>
          <button className="btn p" id="btnAddUser" type="button" onClick={() => void addUser()}>Add user</button>
        </div>
      </div>
      <details id="mailBox" style={{ marginTop: 12 }}>
        <summary><b>Mail for "Forgot password?"</b> <span className="hint" id="mailState">{users ? (mail.ready ? '· set: links go by mail' : '· not set: requests show on this page') : ''}</span></summary>
        <p className="hint" style={{ margin: '6px 0' }}>With a mail server set, a person who presses <i>Forgot password?</i> gets a link by e-mail (it works once, for 2 hours). Without it, their request shows here on Users and you press <i>Reset password</i>.</p>
        <div className="two">
          <div><label className="f" htmlFor="mlHost">Mail server (SMTP)</label><input id="mlHost" className="inp" placeholder="smtp.office365.com" {...m('host')} /></div>
          <div className="two">
            <div><label className="f" htmlFor="mlPort">Port</label><input id="mlPort" className="inp" type="number" {...m('port')} /></div>
            <div><label className="f" htmlFor="mlSec">Security</label><select id="mlSec" className="inp" {...m('security')}><option value="starttls">STARTTLS</option><option value="ssl">SSL</option><option value="none">None</option></select></div>
          </div>
        </div>
        <div className="two">
          <div><label className="f" htmlFor="mlUser">Mail login</label><input id="mlUser" className="inp" autoComplete="off" placeholder="studio@margerp.net" {...m('user')} /></div>
          <div><label className="f" htmlFor="mlPass">Mail password</label><input id="mlPass" className="inp" type="password" autoComplete="new-password" placeholder={!users ? 'empty: keep the saved one' : mail.password_set ? 'saved – empty keeps it' : 'the mail password'} {...m('password')} /></div>
        </div>
        <div className="two">
          <div><label className="f" htmlFor="mlFrom">From (e-mail)</label><input id="mlFrom" className="inp" placeholder="studio@margerp.net" {...m('sender')} /></div>
          <div><label className="f" htmlFor="mlUrl">Studio address (in the link)</label><input id="mlUrl" className="inp" placeholder="http://10.0.0.5:8778" {...m('studio_url')} /></div>
        </div>
        <div style={{ marginTop: 8 }}>
          <label className="f" htmlFor="mlCc">Always send run reports to (besides who ran it and the reviewers of its cases)</label>
          <input id="mlCc" className="inp" placeholder="ajay.aj@margerp.net, sanjeev.k@margerp.net" {...m('report_cc')} />
        </div>
        <div className="row" style={{ marginTop: 10, gap: 6 }}>
          <button className="btn p" id="btnMailSave" type="button" onClick={() => void saveMail()}>Save</button>
          <button className="btn" id="btnMailTest" type="button" onClick={() => void testMail()}>Send a test mail to me</button>
          <span className="hint" id="mailMsg" style={{ color: mailMsg.color || undefined }}>{mailMsg.text}</span>
        </div>
      </details>
      <div style={{ overflowX: 'auto', marginTop: 12 }}>
        <table className="um-table" id="usersTable">
          <thead>
            <tr><th>User</th><th>Role</th><th>Status</th><th>MargBooks login</th><th>Last login</th><th></th></tr>
          </thead>
          <tbody>
            {err ? (
              <tr><td colSpan={6}>{err}</td></tr>
            ) : (
              (users || []).map((u) => (
                <tr key={u.username}>
                  <td>
                    <div className="u-cell">
                      <span className="u-av">{ini(u)}</span>
                      <span>
                        <b>{u.name || u.username}{me === u.username && <> <span className="tag t-ink" style={{ display: 'inline-flex' }}>you</span></>}</b>
                        <span>{u.username}</span>
                      </span>
                    </div>
                  </td>
                  <td>
                    <select className="inp role-sel" data-urole={u.username} aria-label={`Role of ${u.username}`} value={u.role} onChange={(e) => void setRole(u.username, e.target.value)}>
                      <option value="qa">QA</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    {u.reset_asked && u.reset_asked.at && !u.disabled && (
                      <>
                        <span className="pill need" style={{ background: '#FDECEC', color: 'var(--bad)' }} title={u.reset_asked.mail_error ? 'The mail did not go out: ' + u.reset_asked.mail_error : 'Asked on the login page. Press Reset password and send them the link.'}>
                          Forgot password · {when(u.reset_asked.at / 1)}
                        </span>{' '}
                      </>
                    )}
                    {u.disabled ? <span className="pill off">Disabled</span> : u.invite_open ? <span className="pill need" title="Their set-your-password link is not used yet">Invite pending</span> : <span className="pill on">Active</span>}
                  </td>
                  <td>{u.mb_user ? <span className="pill on" title={u.mb_user}>Set</span> : <span className="pill need" title="They add it in Settings > My MargBooks login">Not set</span>}</td>
                  <td className="hint">{when(u.last_login)}</td>
                  <td>
                    <div className="u-actions">
                      <button className="btn" data-ureset={u.username} onClick={() => void reset(u.username)}>Reset password</button>
                      <button className="btn" data-uemail={u.username} onClick={() => void changeEmail(u.username)}>Change e-mail</button>
                      <button className={`btn ${u.disabled ? '' : 'danger'}`} data-uoff={u.username} data-off={u.disabled ? 0 : 1} onClick={() => void toggleOff(u)}>{u.disabled ? 'Enable' : 'Disable'}</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
