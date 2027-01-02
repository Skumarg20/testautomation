/**
 * Control Room settings without the Control Room screen (backend/framework/cr_api.py, spec D.4 step 4).
 *
 *  rows(page)            the Control Room rows from the app's own localStorage copy (controlRoomData), mapped by
 *                        backend/config/cr_api_map.json (written and checked by backend/tools/cr_calibrate.py)
 *  save(page, changes)   ONE POST <gateway>/v4.2/Profiler/Save with the headers of the app's own last gateway call,
 *                        refused unless those headers are for the company the page is in; then the company is
 *                        opened again and the server's values are checked.
 * Any surprise returns null and the caller uses the Control Room screen. Off with CR_FAST=0.
 * The copied headers carry the sign-in token: they are kept in memory only and NEVER logged.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';
import { ROOT, switches } from './config';
import { LS_GET_JS } from './js';
import * as qa from './qaCompany';
import { gatewayBase } from './envHosts';

interface MapRow { codes: Record<string, string>; field: number | string; idx: number | string; label: string }
interface CrMap { rows?: Record<string, MapRow>; labels?: Record<string, string> }

export interface Row {
  label: string; css: string; id?: string; kind?: string; value: string | null; options: string[]; hidden?: boolean; _api?: boolean;
}

let MAP: CrMap | null = null;
export function loadMap(): CrMap {
  if (!MAP) {
    try {
      MAP = JSON.parse(fs.readFileSync(path.join(ROOT, 'backend', 'config', 'cr_api_map.json'), 'utf-8')) as CrMap;
    } catch {
      MAP = {};
    }
  }
  return MAP;
}

const SKIP = new Set(['content-length', 'host', 'connection', 'accept-encoding', 'cookie', 'origin', 'sec-fetch-site',
  'sec-fetch-mode', 'sec-fetch-dest']);
const HDR = new WeakMap<BrowserContext, Record<string, string>>();
const GW = new WeakMap<BrowserContext, string>();
const WATCHED = new WeakSet<BrowserContext>();

/** cr_api.watch: remember the headers of the app's own gateway API calls in this context (once per context). */
export function watch(context: BrowserContext): void {
  if (WATCHED.has(context)) return;
  WATCHED.add(context);
  context.on('request', (req) => {
    try {
      if (!['xhr', 'fetch'].includes(req.resourceType())) return;
      const base = gatewayBase(req.url());             // the environment's own gateway (lib/envHosts.ts)
      if (!base) return;
      const h = req.headers();
      if (!('complinkid' in h) || !('authorization' in h)) return;
      const keep: Record<string, string> = {};
      for (const [k, v] of Object.entries(h)) if (!SKIP.has(k.toLowerCase()) && !k.startsWith(':')) keep[k] = v;
      HDR.set(context, keep);
      GW.set(context, base);
    } catch {
      /* ignore */
    }
  });
}

type Model = { k: string; data: { profilerModel?: Record<string, unknown> & { FieldsData?: unknown[]; complinkid?: unknown } } };

async function model(page: Page): Promise<Model | null> {
  try {
    const got = (await page.evaluate(LS_GET_JS)) as { k: string; v: string } | null;
    if (!got?.v) return null;
    const data = JSON.parse(got.v) as Model['data'];
    if (!Array.isArray(data?.profilerModel?.FieldsData)) return null;
    return { k: got.k, data };
  } catch {
    return null;
  }
}

function codes(data: Model['data']): Map<number, unknown[]> {
  const out = new Map<number, unknown[]>();
  for (const f of (data.profilerModel?.FieldsData ?? []) as { fieldId: unknown; ActionData?: { action?: unknown }[] }[]) {
    const id = Number(f.fieldId);
    if (Number.isFinite(id)) out.set(id, (f.ActionData ?? []).map((a) => a?.action));
  }
  return out;
}

function valueOf(e: MapRow, c: Map<number, unknown[]>): string | null {
  const acts = c.get(Number(e.field));
  const idx = Number(e.idx);
  if (!acts || idx >= acts.length) return null;
  const code = acts[idx] === null || acts[idx] === undefined ? '' : String(acts[idx]);
  for (const [text, cd] of Object.entries(e.codes)) if (String(cd) === code) return text;
  return code === '' ? '' : null;
}

/** cr_api.rows: every mapped row with its value now (no screen); null to use the screen. */
export async function rows(page: Page): Promise<Row[] | null> {
  if (!switches.crFast) return null;
  const m = loadMap().rows ?? {};
  const got = await model(page);
  if (!Object.keys(m).length || !got) return null;
  const c = codes(got.data);
  const out: Row[] = [];
  for (const [css, e] of Object.entries(m)) {
    const v = valueOf(e, c);
    if (v === null) continue;
    out.push({ label: e.label, css, id: css.split('#').pop(), kind: 'choice', value: v, options: Object.keys(e.codes), hidden: false, _api: true });
  }
  if (out.length < 0.8 * Object.keys(m).length) return null; // the app's copy does not look like the map
  for (const [css, label] of Object.entries(loadMap().labels ?? {})) {
    if (!(css in m)) out.push({ label, css, id: css.split('#').pop(), kind: 'choice', value: null, options: [], hidden: false, _api: false });
  }
  return out;
}

export function canSave(page: Page, cssList: string[]): boolean {
  const m = loadMap().rows ?? {};
  return switches.crFast && !!HDR.get(page.context()) && cssList.every((c) => c in m);
}

function companyOk(hdr: Record<string, string>, data: Model['data']): boolean {
  let h: string;
  try {
    h = Buffer.from(hdr.complinkid ?? '', 'base64').toString('utf-8').trim();
  } catch {
    h = String(hdr.complinkid ?? '').trim();
  }
  return !!h && h === String(data.profilerModel?.complinkid ?? '').trim();
}

export interface SaveResult { ok: boolean; changed: number; seconds: number; notes: { label: string; from: string; to: string }[] }

/** cr_api.save: changes = [(css, wanted option text)]; null when not done this way (the caller uses the screen). */
export async function save(page: Page, changes: [string, string][], log?: (s: string) => void): Promise<SaveResult | null> {
  const say = log ?? (() => undefined);
  if (!switches.crFast || !changes.length) return null;
  const t0 = Date.now();
  const m = loadMap().rows ?? {};
  const ctx = page.context();
  const hdr = HDR.get(ctx);
  const gw = GW.get(ctx);
  const got = await model(page);
  if (!hdr || !gw || !got) {
    say(`      (quick setting change not possible here: headers=${!!hdr} copy=${!!got}; using the screen)`);
    return null;
  }
  if (!companyOk(hdr, got.data)) {
    say("      (quick setting change: the app's last call was for another company; using the screen)");
    return null;
  }
  const c = codes(got.data);
  const cd: { fieldId: number; newValue: string; index: number }[] = [];
  const cv: { Description: string; oldValue: string; newValue: string }[] = [];
  const wantCodes: [MapRow, string][] = [];
  for (const [css, want] of changes) {
    const e = m[css];
    if (!e) return null;
    let code: string | undefined = e.codes[String(want).trim()];
    if (code === undefined) {
      code = Object.entries(e.codes).find(([t]) => t.trim().toLowerCase() === String(want).trim().toLowerCase())?.[1];
    }
    if (code === undefined) {
      say(`      (quick setting change: ${JSON.stringify(e.label)} has no option ${JSON.stringify(want)}; using the screen)`);
      return null;
    }
    const old = valueOf(e, c);
    if (old !== null && old.trim().toLowerCase() === String(want).trim().toLowerCase()) continue;
    cd.push({ fieldId: Number(e.field), newValue: code, index: Number(e.idx) });
    cv.push({ Description: e.label, oldValue: old ?? '', newValue: want });
    wantCodes.push([e, code]);
  }
  if (!cd.length) return { ok: true, changed: 0, seconds: 0, notes: [] };
  const pm = got.data.profilerModel ?? {};
  const body: Record<string, unknown> = {};
  for (const k of Object.keys(pm)) if (k !== 'FieldsData') body[k] = pm[k];
  Object.assign(body, { FieldsData: [], changeValue: cv, changedata: cd });
  let res: { status?: { status?: unknown } } = {};
  try {
    const resp = await page.request.post(`${gw}/Profiler/Save?isShowLoader=true`, {
      data: JSON.stringify(body), headers: { ...hdr, 'content-type': 'application/json' }, timeout: 60000,
    });
    res = resp.ok() ? ((await resp.json()) as typeof res) : {};
  } catch (e) {
    say(`      (quick setting change: the save call failed: ${String((e as Error).message).split('\n')[0].slice(0, 120)}; using the screen)`);
    return null;
  }
  if (String(res?.status?.status ?? '') !== '1') {
    say(`      (quick setting change: the app did not accept it: ${JSON.stringify(res).slice(0, 160)}; using the screen)`);
    return null;
  }
  // the app builds what its screens use from the server's settings only when a company is opened: open it again
  try {
    await qa.switchCompany(page, await qa.current(page), true);
  } catch (e) {
    say(`      (quick setting change: saved, but opening the company again failed: ${String((e as Error).message).slice(0, 120)})`);
    return null;
  }
  const now = await model(page);
  const nc = now ? codes(now.data) : new Map<number, unknown[]>();
  const bad = wantCodes.filter(([e, code]) => String((nc.get(Number(e.field)) ?? [])[Number(e.idx)]) !== String(code)).map(([e]) => e.label);
  if (bad.length) {
    say(`      (quick setting change: the server does not show the new value of ${JSON.stringify(bad.slice(0, 3))}; using the screen)`);
    return null;
  }
  return {
    ok: true, changed: cd.length, seconds: Math.round((Date.now() - t0) / 100) / 10,
    notes: cv.map((x) => ({ label: x.Description, from: x.oldValue, to: x.newValue })),
  };
}
