/* Write screen (old page: section #v-write, renderEditor, drawLines, metaHtml, the editor bindings, writeAsText).
   Free text, checked line by line by the agent; Generate code hands the script to the shared pipeline below.
   Payload: {open: '<test id>'} (Test cases > Write as normal text) fills the steps from that case's text. */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useStudio } from '../lib/studio'
import { toast } from '../lib/ui'
import { BackBar } from './common/returnTo'
import Pipeline, { FbBtn, TokLine } from './record/Pipeline'
import { generate, newBlankCase, openEditor, openSavedCase, refreshWrite, resetRec, saveDraft, stopWriteTimers, teach, writeAsText } from './record/actions'
import { emit, getRec, low, meName, newCase, syncEnv, useStore, W, type Any } from './record/store'

const LH = 28
const KIND: Record<string, string> = { login: 'Log in', open: 'Open screen', pick: 'Select', search: 'Search', item: 'Add item', fill: 'Type value', click: 'Click', verify: 'Check', wait: 'Wait', bulk: 'Bulk bills' }
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function alike(a: string, b: string) {
  // letter-pair likeness 0..1 (Dice): 'qty' ~ 'Quantity' passes, 'save' ~ 'Salt Required?' does not
  const pairs = (x: string) => {
    x = String(x).toLowerCase().replace(/[^a-z0-9]/g, '')
    const o: string[] = []
    for (let i = 0; i < x.length - 1; i++) o.push(x.slice(i, i + 2))
    return o
  }
  const A = pairs(a),
    B = pairs(b)
  if (!A.length || !B.length) return false
  const bb = [...B]
  let hit = 0
  A.forEach((p) => {
    const k = bb.indexOf(p)
    if (k >= 0) {
      hit++
      bb.splice(k, 1)
    }
  })
  const lb = String(b).toLowerCase(),
    la = String(a).toLowerCase()
  const sa = la.replace(/[^a-z0-9]/g, ''),
    sb = lb.replace(/[^a-z0-9]/g, '') // 'qty' in 'quantity': letters in order
  let j = 0
  for (const ch of sb) if (ch === sa[j]) j++
  if (sa.length > 2 && sa[0] === sb[0] && j === sa.length) return true
  return (2 * hit) / (A.length + B.length) >= 0.45 || lb.includes(la) || la.split(/\s+/).some((w) => w.length > 2 && lb.includes(w))
}

const handled = new WeakSet<object>()

function Meta({ p, i, line, isAdmin, useLine }: { p: Any; i: number; line: string; isAdmin: boolean; useLine: (i: number, t: string, ai?: boolean) => void }) {
  if (p.status === 'empty') return null
  if (p.status === 'note') return <span className="hint">Note – not run</span>
  if (p.status === 'ok') {
    const taught = p.learned ? <> <span className="tag t-ai">taught word</span></> : null
    const ai = W.usedAI.has(low(line)) ? <> <span className="tag t-ai">from AI</span></> : null
    if (p.kind === 'login') return <><span className="crumb">Login page</span> › <b>User ID</b>, <b>Password</b>, <b>Login</b> <span className="hint">values from Settings</span>{ai}</>
    if (p.kind === 'open') return <><span className="crumb">Screen</span> › <b>{p.screen}</b> <code>{p.route || ''}</code>{ai}</>
    if (p.kind === 'verify') return <><span className="crumb">{p.screen || 'Page'}</span> › text <b>“{p.what}”</b> <span className="tag t-mute">Check</span>{ai}</>
    if (p.kind === 'wait') return <span className="tag t-mute">Wait {p.secs} s</span>
    if (p.kind === 'setting') return <><span className="crumb">Control Room</span> › <b>{p.label}</b> = <b>{p.value}</b> <span className="tag t-mute">Setting · put back after the test</span></>
    if (p.kind === 'bulk') return <><span className="crumb">{p.screen || 'Sale Bill'}</span> × <b>{p.count}</b> bills · <b>{p.items}</b> items each · random <span className="tag t-mute">Bulk</span></>
    const f = p.field || { name: '?', sel: '' }
    const extras: Any[] = p.extras || []
    return (
      <>
        <span className="crumb">{p.screen}</span> › <b>{f.name}</b> <code>{f.sel}</code> <span className="tag t-mute">{KIND[p.kind] || p.kind}</span>
        {p.value !== undefined && p.value !== null && <> <span className="val">{String(p.value)}{p.qty && !extras.length ? ' × ' + p.qty : ''}</span></>}
        {extras.map((x, k) => <span key={k}> · <b>{x.field.name}</b> <code>{x.field.sel}</code> <span className="val">{x.value}</span></span>)}
        {taught}{ai}
      </>
    )
  }
  const local: string[] = []
  ;(p.fixes || []).forEach((f: string) => local.push(p.term ? line.replace(new RegExp(reEsc(p.term), 'i'), f) : f))
  ;(p.sugg || []).forEach((s: string) => local.push(s))
  const s = W.aiSug[low(line)]
  return (
    <>
      <div className="serr">✗ {p.note} <span>– {p.why || ''}</span></div>
      {local.length ? (
        <div className="locsug">
          <span className="hint">Suggestion (0 tokens):</span>
          {local.map((l, k) => (
            <button key={k} className="chip" data-use={i} data-text={l} onClick={() => { useLine(i, l); toast('Line fixed.') }}>{l}</button>
          ))}
          {p.term && isAdmin && (p.fixes || []).length
            ? (p.fixes as string[]).filter((f) => alike(p.term, f)).map((f, k) => (
                <button key={'t' + k} className="chip fix" data-teach={i} data-field={f} title="Remember this word for everyone" onClick={() => void teach(i, f)}>Teach “{p.term}” = {f}</button>
              ))
            : null}
        </div>
      ) : !s ? (
        <div className="aisug pend">✦ AI will suggest a fix when you stop typing…</div>
      ) : s.pending ? (
        <div className="aisug pend">✦ Asking AI (only this line + matching field names)…</div>
      ) : s.ok ? (
        <div className="aisug">
          ✦ AI suggests <b>{String(s.rewrite).split('\n').map((t, k, a) => <span key={k}>{t}{k < a.length - 1 && <br />}</span>)}</b>
          <button className="btn a sm" data-ai={i} data-text={s.rewrite} onClick={() => { W.usedAI.add(low(s.rewrite)); useLine(i, s.rewrite); toast('AI suggestion used – checked against app memory ✓') }}>Use</button>
          <span className="hint">{s.cached ? 'cached · 0 tokens' : s.tokens + ' tokens'} · checked against app memory</span>
        </div>
      ) : (
        <div className="aisug no">✦ {s.msg || 'AI could not map this line.'}</div>
      )}
    </>
  )
}

export default function Write() {
  const studio = useStudio()
  syncEnv(studio)
  useStore()
  const { st, me, isAdmin, tests, allModules, payload } = studio
  const taRef = useRef<HTMLTextAreaElement>(null)
  const checkRef = useRef<HTMLDivElement>(null)
  const [caret, setCaret] = useState(-1)
  const [focused, setFocused] = useState(false)

  // opening the screen: the pipeline belongs to Write, the case on screen is checked again
  useLayoutEffect(() => {
    if (getRec().src !== 'written') resetRec('written')
    openEditor()
    return stopWriteTimers
  }, [])
  useEffect(() => {
    const p = payload as { open?: string; text?: { name?: string; module?: string; lines?: string[] }; name?: string; module?: string } | null
    if (!p || typeof p !== 'object' || handled.has(p)) return
    handled.add(p)
    if (p.open) void writeAsText(p.open, p.text)
    else if (p.name)
      // Test cases > write a new case with this name / module
      newBlankCase(false, () => {
        const c = W.cur
        if (!c) return
        c.name = p.name || ''
        if (p.module && allModules().includes(p.module)) c.module = p.module
        emit()
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload])
  // "You are" changed: a new case is written by the new name
  useEffect(() => {
    if (W.cur && !W.cur.id && me) {
      W.cur.author = me
      emit()
    }
  }, [me])

  const cur = W.cur || newCase()
  const lines = cur.lines
  const P = lines.map((l, i) => (l.trim() && W.parsed[i] ? W.parsed[i] : { status: 'empty' }))
  const ci = focused ? caret : -1
  const bad = P.filter((p) => p.status === 'bad').length,
    good = P.filter((p) => p.status === 'ok').length
  const picks = tests.filter((t) => t.lines)
  const mods = allModules([cur.module])

  const setText = (v: string) => {
    if (!W.cur) W.cur = newCase()
    W.cur.lines = v.split('\n')
    refreshWrite()
  }
  const caretLine = () => {
    const ta = taRef.current
    return ta ? ta.value.slice(0, ta.selectionStart).split('\n').length - 1 : -1
  }
  const caretMoved = () => {
    const i = caretLine()
    setCaret(i)
    checkRef.current?.querySelector(`.ck[data-line="${i}"]`)?.scrollIntoView({ block: 'nearest' })
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return
    e.preventDefault()
    const ta = e.currentTarget,
      s = ta.selectionStart
    ta.setRangeText('  ', s, ta.selectionEnd, 'end')
    W.dirty = true
    setText(ta.value)
  }
  const useLine = (i: number, text: string) => {
    const ls = [...(W.cur?.lines || [''])]
    ls[i] = text
    if (W.cur) W.cur.lines = ls
    refreshWrite(true)
  }
  const addLine = (text: string) => {
    if (!W.cur) W.cur = newCase()
    const v = W.cur.lines.join('\n').replace(/\s+$/, '')
    const nv = (v ? v + '\n' : '') + text
    W.cur.lines = nv.split('\n')
    refreshWrite(true)
    setTimeout(() => {
      const ta = taRef.current
      if (ta) {
        ta.focus()
        ta.setSelectionRange(ta.value.length, ta.value.length)
      }
    }, 0)
  }
  const goLine = (i: number) => {
    const ta = taRef.current
    if (!ta) return
    const pos = ta.value.split('\n').slice(0, i + 1).join('\n').length
    ta.focus()
    ta.setSelectionRange(pos, pos)
    caretMoved()
  }

  return (
    <>
      <BackBar />
      <div className="ph">
        <div>
          <h1>Write a test case</h1>
          <p>Write the case in your own words – one step per line, values in "quotes". Every line is checked as you type.</p>
        </div>
        <span className="sp" />
        <span id="wTok"><TokLine src="written" /></span>
      </div>
      <div className="card w-head">
        <div>
          <label className="f" htmlFor="tName">Test case name</label>
          <input id="tName" className="inp" placeholder="e.g. Sale bill with discount" value={cur.name} onChange={(e) => { if (!W.cur) W.cur = newCase(); W.cur.name = e.target.value; W.dirty = true; emit() }} />
        </div>
        <div>
          <label className="f" htmlFor="tMod">Module</label>
          <select id="tMod" className="inp" value={cur.module} onChange={(e) => { if (W.cur) { W.cur.module = e.target.value; emit() } }}>
            {mods.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="f">Written by</label>
          <div className="inp" id="tAuthor" style={{ background: '#F6F8FB' }}>{(cur.author || meName()) + (cur.id ? ' · ' + cur.id : ' · new')}</div>
        </div>
        <div>
          <label className="f" htmlFor="tPick">Open</label>
          <select id="tPick" className="inp" value="" onChange={(e) => void openSavedCase(e.target.value)}>
            <option value="">Open a saved case…</option>
            {picks.map((t) => <option key={t.id} value={t.id}>{`${t.id} · ${t.name} (${t.author})`}</option>)}
          </select>
        </div>
        <button className="btn" id="btnNew" onClick={() => newBlankCase()}>+ New case</button>
      </div>
      <div className="wr-grid">
        <div className="card" style={{ padding: 0 }}>
          <div className="steps-head">
            <b>Test steps</b><span className="hint">One step per line · values in "quotes"</span><span className="grow" />
            <span id="score">
              {bad ? (
                <><span className="tag t-bad">{bad} line{bad > 1 ? 's' : ''} to fix</span> <span className="tag t-ok">{good} OK</span></>
              ) : good ? (
                <span className="tag t-ok">All {good} lines mapped</span>
              ) : null}
            </span>
          </div>
          <div className="ted">
            <div className="tgut" id="tgut" aria-hidden="true">
              {P.map((p, i) => <div key={i} className={p.status}>{i + 1}<i>{p.status === 'ok' ? '✓' : p.status === 'bad' ? '✗' : p.status === 'note' ? '#' : ''}</i></div>)}
            </div>
            <div className="tarea">
              <div className="tbands" id="tbands">
                {P.map((p, i) => <div key={i} className={`${p.status}${i === ci ? ' cur' : ''}`} />)}
              </div>
              <textarea id="tsrc" ref={taRef} spellCheck={false} aria-label="Test steps, one per line" value={lines.join('\n')}
                style={{ height: Math.max(lines.length + 1, 8) * LH + 20 }}
                onChange={(e) => { W.dirty = true; setText(e.target.value) }}
                onClick={caretMoved} onKeyUp={caretMoved} onKeyDown={onKey}
                onFocus={() => { setFocused(true); setCaret(caretLine()) }} onBlur={() => setFocused(false)} />
            </div>
          </div>
          <div className="ins">
            <span className="hint">Insert:</span>
            <span id="palette" className="chips">
              {W.palette.map((c, k) => <button key={k} className="chip" data-add={c} onClick={() => addLine(c)}>{c}</button>)}
            </span>
          </div>
          <div className="steps-foot">
            <span className="tag t-ai" id="aiUse">{`AI this month: ${(st.ai?.used || 0).toLocaleString('en-IN')} tokens`}</span>
            <span className="grow" />
            <button className="btn" id="btnSave" onClick={() => void saveDraft()}>Save draft</button>
            <button className="btn p lg" id="btnGen" disabled={!!bad || !good} title={bad ? 'Fix the red lines first' : ''} onClick={() => void generate()}>Generate code</button>
          </div>
        </div>
        <div className="card" style={{ padding: 0 }}>
          <div className="steps-head"><b>Live check</b><span className="hint">What each line maps to in the app</span></div>
          <div className="check-body" id="tcheck" ref={checkRef}>
            {P.some((p) => p.status !== 'empty') ? (
              P.map((p, i) =>
                p.status === 'empty' ? null : (
                  <div key={i} className={`ck ${p.status}${i === ci ? ' cur' : ''}`} data-line={i} onClick={(e) => { if (!(e.target as Element).closest('button')) goLine(i) }}>
                    <div className="ckh">
                      <span className="ckn">{i + 1}</span>
                      <span className="sst">{p.status === 'ok' ? '✓' : p.status === 'bad' ? '✗' : '#'}</span>
                      <b>{lines[i].trim()}</b>
                      {p.status === 'bad' && <FbBtn ctx={{ place: 'write', kind: 'studio', step: lines[i].trim(), context: { Module: cur.module || '', Test: cur.name || '' } }} label="Studio is wrong?" cls="fb-link" />}
                    </div>
                    <div className="smeta"><Meta p={p} i={i} line={lines[i]} isAdmin={isAdmin} useLine={useLine} /></div>
                  </div>
                ),
              )
            ) : (
              <p className="hint" style={{ padding: 12, margin: 0 }}>Start typing on the left, for example: <code>create sale bill</code></p>
            )}
          </div>
        </div>
      </div>
      <div id="writeSlot">
        <Pipeline />
      </div>
    </>
  )
}
