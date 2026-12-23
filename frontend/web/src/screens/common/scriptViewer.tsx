/* Script viewer / editor (old page: #sv, SV, openSV, svDraw, svMode, saveSV, svJump, closeSV): the whole script
   file as text, the lines of this test highlighted. A QA reads it; a Studio admin may Edit and Save it
   (api/scripts/save checks Python syntax and keeps a backup). Any screen calls openScriptViewer(node, edit).
   <ScriptViewerHost/> is mounted once in App. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, enc } from '../../lib/api'
import { useStudio } from '../../lib/studio'
import { toast } from '../../lib/ui'

let opener: ((node: string, edit?: boolean) => void) | null = null
export function registerScriptViewer(fn: ((node: string, edit?: boolean) => void) | null) {
  opener = fn
}
/** Open the script of a test (node id as the API gives it: api/scripts/source?node=...). */
export function openScriptViewer(node: string, edit = false) {
  opener?.(node, edit)
}

type Sv = { node: string; text: string; hash: string; start: number; end: number; file: string }
type Src = { text: string; hash: string; start: number; end: number; file: string }

function copyText(t: string) {
  const ok = () => toast('Script copied.')
  const no = () => toast('The browser did not allow copying: select the text and press Ctrl+C.')
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, no)
  else no()
}

export function ScriptViewerHost() {
  const { isAdmin } = useStudio()
  const [sv, setSv] = useState<Sv | null>(null)
  const [value, setValue] = useState('')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [jumpAt, setJumpAt] = useState(0)          // asks for a jump to this test after the text is drawn
  const ta = useRef<HTMLTextAreaElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const dirty = !!sv && editing && value !== sv.text

  const open = useCallback(
    async (node: string, edit = false) => {
      let d: Src
      try {
        d = await api<Src>(`api/scripts/source?node=${enc(node)}`)
      } catch (e) {
        toast((e as Error).message)
        return
      }
      setSv({ node, text: d.text, hash: d.hash, start: d.start, end: d.end, file: d.file })
      setValue(d.text)
      setEditing(!!edit && isAdmin)
      setJumpAt((n) => n + 1)
    },
    [isAdmin],
  )
  useEffect(() => {
    registerScriptViewer((n, e) => void open(n, e))
    return () => registerScriptViewer(null)
  }, [open])

  const jump = useCallback(() => {
    if (!sv || !sv.start) return
    const t = ta.current
    if (body.current) body.current.scrollTop = Math.max(0, (sv.start - 4) * 20)
    if (editing && t) {
      const lines = t.value.split('\n')
      const pos = lines.slice(0, sv.start - 1).join('\n').length + (sv.start > 1 ? 1 : 0)
      t.focus({ preventScroll: true })
      t.setSelectionRange(pos, pos)
    }
  }, [sv, editing])
  useLayoutEffect(() => {
    if (!jumpAt) return
    jump()
    if (editing) ta.current?.focus({ preventScroll: true })
    else closeBtn.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpAt])

  const close = useCallback(() => {
    if (dirty && !confirm('You have unsaved changes in this script. Close without saving?')) return
    setSv(null)
    setEditing(false)
  }, [dirty])

  const save = async () => {
    if (!sv || saving) return
    setSaving(true)
    try {
      const d = await api<{ hash: string; start: number; end: number; file: string }>('api/scripts/save', { node: sv.node, text: value, hash: sv.hash })
      setSv({ ...sv, text: value.replace(/\r\n/g, '\n'), hash: d.hash, start: d.start, end: d.end, file: d.file })
      setValue((v) => v.replace(/\r\n/g, '\n'))
      setEditing(false)
      toast(d.start ? 'Script saved. Run it to check your fix.' : 'Saved, but this test name is no longer in the file.')
    } catch (e) {
      toast((e as Error).message)
    }
    setSaving(false)
  }

  // Escape anywhere closes it; a page close with unsaved changes asks first
  useEffect(() => {
    if (!sv) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()       // the viewer closes first (not the drawer / modal under it)
        close()
      }
    }
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [sv, dirty, close])

  if (!sv) return null
  const n = value.split('\n').length
  const edit = editing && isAdmin
  return (
    <div className="sv-bg" id="sv" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sv" role="dialog" aria-modal="true" aria-labelledby="svTitle">
        <div className="sv-head">
          <div className="grow" style={{ minWidth: 0 }}>
            <b id="svTitle">{sv.node.split('::').pop()!.replace(/^test_/, '').replace(/_/g, ' ')}</b>
            <div className="cs-node" id="svFile">{`e2e_scripts/${sv.file}` + (sv.start ? `  ·  lines ${sv.start}–${sv.end}` : '')}</div>
          </div>
          <span id="svState">{edit ? <span className="tag t-warn">editing</span> : <span className="tag t-mute">read only</span>}</span>
          <button className="btn sm" id="svJump" onClick={jump}>Go to this test</button>
          <button className="btn sm" id="svCopy" onClick={() => copyText(value)}>Copy</button>
          {isAdmin && !edit ? (
            <button className="btn p sm" id="svEdit" onClick={() => { setEditing(true); setTimeout(() => ta.current?.focus(), 0) }}>Edit</button>
          ) : null}
          {edit ? (
            <>
              <button className="btn sm" id="svCancel" onClick={() => { if (dirty && !confirm('Throw away your changes?')) return; setValue(sv.text); setEditing(false) }}>Cancel</button>
              <button className="btn g sm" id="svSave" disabled={saving} onClick={() => void save()}>Save</button>
            </>
          ) : null}
          <button className="btn sm" id="svClose" aria-label="Close" ref={closeBtn} onClick={close}>Close</button>
        </div>
        <div className="code">
          <div className="sv-body" id="svBody" ref={body}>
            <div className="gut" id="svGut">
              {Array.from({ length: n }, (_, i) => (
                <div key={i} className={i + 1 >= sv.start && i + 1 <= sv.end ? 'in' : ''}>{i + 1}</div>
              ))}
            </div>
            <div className="sv-pane">
              <div className="sv-hl" id="svHl" style={sv.start ? { display: 'block', top: 10 + (sv.start - 1) * 20, height: (sv.end - sv.start + 1) * 20 } : { display: 'none' }} />
              <textarea
                id="svText"
                ref={ta}
                spellCheck={false}
                readOnly={!edit}
                aria-label="Script text"
                value={value}
                style={{ height: n * 20 + 24 }}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                    e.preventDefault()
                    if (edit) void save()
                  } else if (e.key === 'Tab' && edit) {
                    e.preventDefault()
                    const t = e.currentTarget
                    t.setRangeText('    ', t.selectionStart, t.selectionEnd, 'end')
                    setValue(t.value)
                  }
                }}
              />
            </div>
          </div>
        </div>
        <p className="hint" id="svHint" style={{ margin: '6px 2px 0' }}>
          {edit
            ? 'Edit the script here, then Save (Ctrl+S). It is checked for Python syntax before saving, and the old version is kept in e2e_scripts/results/studio-backups/.'
            : isAdmin
              ? 'The whole file, as plain text. The highlighted lines are this test. Press Edit to fix it here.'
              : 'The whole file, as plain text. The highlighted lines are this test. A Studio admin edits and runs scripts.'}
        </p>
      </div>
    </div>
  )
}
