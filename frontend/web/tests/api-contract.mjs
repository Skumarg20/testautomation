// Contract test of src/lib/api.ts (run: npm test). Runs the real api.ts in Node against a fake server.
// Why: api.ts once threw for every 200 reply that had an "error" field. Job status replies carry the reason a JOB
// failed in "error" (next to state "failed"), so every failed job was hidden: the Record screen polled a finished
// company opening for 5 minutes with a frozen timer and never showed why (prod 29-Dec-2026).
// Rule tested here: only HTTP 4xx/5xx, a reply that is not JSON, or no reply at all is a failed call.
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'api-contract-'))
try {
  // api.ts imports ./track (which imports api.ts back): give it a stub that records the events
  writeFileSync(join(dir, 'track.ts'), 'export const events: unknown[] = []\nexport function track(type: string, data?: unknown) { events.push([type, data]) }\n')
  writeFileSync(join(dir, 'api.ts'), readFileSync(join(here, '..', 'src', 'lib', 'api.ts'), 'utf8').replace("from './track'", "from './track.ts'"))
  const { api, ApiError } = await import(pathToFileURL(join(dir, 'api.ts')).href)
  const { events } = await import(pathToFileURL(join(dir, 'track.ts')).href)
  globalThis.window = { location: { origin: 'http://studio', pathname: '/' } }
  globalThis.location = globalThis.window.location
  let reply
  globalThis.fetch = async () => reply()
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } })
  let failures = 0
  const check = (name, cond, extra = '') => { if (!cond) failures++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? '  ' + extra : ''}`) }
  const thrown = async (fn) => { try { await fn(); return null } catch (e) { return e } }

  reply = () => json({ state: 'failed', error: 'MargBooks could not open X: it is not in the company list', seconds: 30 })
  const d1 = await api('api/record/prepare/status?job=p1').catch((e) => ({ thrown: String(e) }))
  check('a 200 reply of a failed job is data (state + error), not a thrown error', d1.state === 'failed' && /company list/.test(d1.error), JSON.stringify(d1))
  check('a failed job is not tracked as "server said no"', !events.some((x) => x[0] === 'server said no'))

  reply = () => json({ state: 'running', error: '' })
  check('a 200 running reply is returned', (await api('api/record/companies/status?job=c1')).state === 'running')

  reply = () => json({ error: 'This company opening is not known any more (the Studio restarted). Press Record again.' }, 400)
  let e = await thrown(() => api('api/record/prepare/status?job=gone'))
  check('a 400 throws ApiError with its status and the server text', e instanceof ApiError && e.status === 400 && /not known/.test(e.message))

  reply = () => json({ error: 'Something went wrong inside Test Studio' }, 500)
  e = await thrown(() => api('api/x'))
  check('a 500 throws ApiError', e instanceof ApiError && e.status === 500)

  reply = () => new Response('<html>502 Bad Gateway</html>', { status: 200 })
  e = await thrown(() => api('api/x'))
  check('a 200 reply that is not JSON throws', !!e && /unreadable reply/.test(e.message))

  globalThis.fetch = async () => { throw new TypeError('fetch failed') }
  e = await thrown(() => api('api/x'))
  check('no reply (network) throws', !!e && /Cannot reach/.test(e.message))

  console.log(failures ? `${failures} check(s) failed` : 'all checks passed')
  process.exitCode = failures ? 1 : 0
} finally {
  rmSync(dir, { recursive: true, force: true })
}
