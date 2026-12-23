/**
 * Control Room: open, scan, pick a row, set, save, read back (backend/framework/control_room.py, spec D).
 *
 * A setting is named by its label as the Control Room shows it ("Sale BackDate Billing"), "Label #2" for the
 * second row with that label, "Control Room > Label", or "Row > Field" for a field in a row's Configure window.
 * Every write is refused outside a QA test company. The values are always READ BACK after a save.
 */
import type { Page } from '@playwright/test';
import { settings, switches } from './config';
import { click, goto } from './basePage';
import * as crApi from './crApi';
import type { Row } from './crApi';
import { ControlRoomNotOpen, SettingLocked } from './errors';
import { CONFIG_FIELDS_JS, FIND_CARD_JS, KIND_JS, SCAN_JS } from './js';
import * as qa from './qaCompany';
import { assertSafe, dismissModal, forceCloseModal, getToasts, guardedClick } from './safety';
import { safeWait, settle, waitReady } from './settle';

export type { Row };

/** A change made by any setter, in order (the result of a run shows them). */
export const EVENTS: { company: string; label: string; from: string; to: string; how: string; at: string }[] = [];

async function noteSetting(page: Page, label: string, from: unknown, to: unknown, how: string): Promise<void> {
  const co = await qa.current(page).catch(() => '');
  EVENTS.push({ company: co, label, from: from == null ? '' : String(from), to: to == null ? '' : String(to), how, at: new Date().toLocaleTimeString() });
}

// ---------------------------------------------------------------- label helpers

/** control_room._norm_label: lower case, letters and digits only. */
export const normLabel = (t: string) => String(t ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** "Label #2" -> ["Label", 2] */
export function splitNth(label: string): [string, number | null] {
  const m = /^(.+?)\s*#(\d+)$/.exec(label.trim());
  return m ? [m[1], parseInt(m[2], 10)] : [label.trim(), null];
}

/** "Control Room > Loss Indication (Configure) > Net Loss ...?" -> ["Loss Indication", "Net Loss ...?"] */
export function configPath(label: string): [string, string] | null {
  const parts = String(label).split('>').map((p) => p.replace(/\(\s*configure\s*\)/gi, '').trim())
    .filter((p) => p && p.toLowerCase() !== 'control room');
  return parts.length >= 2 ? [parts[parts.length - 2], parts[parts.length - 1]] : null;
}

/**
 * Settings that are not Control Room rows but fields of a row's Configure window, named by their bare label in the
 * cases. 'Stock Negative allowed' (CR 151) and 'Indicate if going in negative stock' (CR 152) sit in the Configure
 * window of the row 'Stock Negative' (ControlRoomDesignData.cs bindCode 3036; screen ControlRoomSettingStockNegative).
 * Live V 4.3.617, 19-Dec-2026: the bare label is not a row in QA Pharma Distribution nor QA GST Billing General.
 */
const CONFIG_WINDOW: Record<string, string> = {
  [normLabel('Stock Negative allowed')]: 'Control Room > Stock Negative (Configure) > Stock Negative allowed',
  [normLabel('Indicate if going in negative stock')]: 'Control Room > Stock Negative (Configure) > Indicate if going in negative stock',
};
export function configWindowLabel(label: string): string {
  if (String(label).includes('>')) return label;
  return CONFIG_WINDOW[normLabel(label)] ?? label;
}

/** Settings the app cannot turn back once changed (the company's data is converted). */
const ONE_WAY = ['pos?', 'pos', 'multi unit required in sale', 'multi unit required in purchase', 'multi unit'];
export function isOneWay(label: string): boolean {
  const n = normLabel(label).replace(/\?+$/, '').trim();
  return ONE_WAY.some((x) => n === normLabel(x).replace(/\?+$/, '').trim());
}

/** control_room._pick_row (spec D.3). */
export function pickRow(rows: Row[], label: string, nth: number | null = null): Row {
  label = label.includes('>') ? label.replace(/^.*>\s*/, '') : label;
  const want = normLabel(label);
  if (!want) throw new ControlRoomNotOpen(`empty setting label ${JSON.stringify(label)}`);
  // A row the app shows without a readable label (it shows a number such as '344' / '345', e.g. 'Edit Outstanding',
  // field 4448 - live 18-Dec-2026, FE_OS_055) is named by its control id: 'ddl4448'.
  const byId = /^ddl(\d+)$/i.exec(label.trim());
  if (byId) {
    const r = rows.filter((x) => (x.css ?? '').toLowerCase().endsWith(`#ddl${byId[1]}`));
    if (r.length === 1) return r[0];
    throw new ControlRoomNotOpen(`No Control Room setting with the control id ${label} (${r.length} rows)`);
  }
  let hits = rows.filter((r) => normLabel(r.label ?? '') === want);
  if (!hits.length) hits = rows.filter((r) => normLabel(r.label ?? '').includes(want));
  if (!hits.length) {
    // the app shows a shortened label ("Patient & Doctor Name Y-must N-not" for the older "... N-not necessary" that
    // 13 cases use, 11-Dec-2026): take a row whose label is the start of the wanted one, when long enough and unique
    const pre = rows.filter((r) => {
      const l = normLabel(r.label ?? '');
      return l.length >= 20 && want.startsWith(l);
    });
    if (pre.length === 1) hits = pre;
  }
  if (!hits.length) {
    const words = new Set((label.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 3));
    const near = [...new Set(rows.filter((r) => (r.label.toLowerCase().match(/[a-z0-9]+/g) ?? []).some((w) => words.has(w))).map((r) => r.label))]
      .sort().slice(0, 8);
    throw new ControlRoomNotOpen(`No Control Room setting labelled ${JSON.stringify(label)}. Close labels: ${JSON.stringify(near)}`);
  }
  if (hits.length > 1 && nth === null) {
    throw new ControlRoomNotOpen(`${hits.length} settings match ${JSON.stringify(label)}: `
      + hits.slice(0, 6).map((r) => `${r.label} [${r.css}]`).join('; ') + ". Use the exact label, or 'Label #2' for the second one.");
  }
  const r = hits[(nth ?? 1) - 1];
  if (!r) throw new ControlRoomNotOpen(`${JSON.stringify(label)} #${nth}: only ${hits.length} row(s) have that label`);
  return r;
}

// ---------------------------------------------------------------- the row cache (CR:385)

const ROWS: { co: string | null; rows: Row[] | null; t: number } = { co: null, rows: null, t: 0 };
const ROWS_TTL_MS = 600_000;

export async function rememberRows(page: Page, rows: Row[]): Promise<void> {
  const co = await qa.current(page).catch(() => null);
  ROWS.co = co;
  ROWS.rows = co && rows.length > 50 ? rows.map((r) => ({ ...r })) : null;
  ROWS.t = Date.now();
}

/** Any step that may change a setting forgets the rows (StepRunner, spec 0.4 step 3). */
export function forgetRows(): void {
  ROWS.co = null;
  ROWS.rows = null;
  ROWS.t = 0;
}

async function cachedRows(page: Page): Promise<Row[] | null> {
  if (!ROWS.rows || Date.now() - ROWS.t > ROWS_TTL_MS) return null;
  try {
    return (await qa.current(page)) === ROWS.co ? ROWS.rows : null;
  } catch {
    return null;
  }
}

/** control_room.quick_rows */
export async function quickRows(page: Page): Promise<Row[] | null> {
  try {
    if (!Object.keys(crApi.loadMap().labels ?? {}).length) return null;
    return await crApi.rows(page);
  } catch {
    return null;
  }
}

/** control_room.quick_save: [(css, text)] with the app's own call; null to use the screen. */
export async function quickSave(page: Page, changes: [string, string][], log?: (s: string) => void): Promise<crApi.SaveResult | null> {
  await qa.requireTestCompany(page, 'change Control Room settings'); // NotATestCompany is raised, never swallowed
  let res: crApi.SaveResult | null;
  try {
    if (!crApi.canSave(page, changes.map(([c]) => c))) return null;
    res = await crApi.save(page, changes, log);
  } catch (e) {
    log?.(`      (quick setting change failed: ${String((e as Error).message).slice(0, 120)}; using the screen)`);
    return null;
  }
  if (res?.changed) {
    forgetRows();
    for (const n of res.notes) await noteSetting(page, n.label, n.from, n.to, 'quick save (checked on the server)');
  }
  return res;
}

// ---------------------------------------------------------------- opening (CR:413)

async function scan(page: Page): Promise<Row[]> {
  const raw = (await page.evaluate(SCAN_JS)) as { settings?: Row[] };
  return (raw?.settings ?? []).filter((r) => !r.hidden);
}

async function looksLikeControlRoom(page: Page): Promise<boolean> {
  let body: string;
  try {
    body = (await page.innerText('body')).toLowerCase();
  } catch {
    return false;
  }
  if (['user privilege', 'user rights', 'assign user'].some((w) => body.includes(w))) {
    if (!body.includes('billing requirement') && !body.includes('control room')) return false;
  }
  return ['control room', 'billing requirement', 'discount & sale logic', 'stock & product handling', 'transaction preference']
    .some((w) => body.includes(w));
}

async function heading(page: Page): Promise<string> {
  try {
    return String(await page.evaluate("() => { const h = document.querySelector('h1,h2,h3,.mhead,.modal-title'); return h ? (h.innerText||'').trim().slice(0,60) : ''; }"));
  } catch {
    return '';
  }
}

async function listCards(page: Page): Promise<string[]> {
  try {
    return (await page.evaluate(String.raw`() => [...document.querySelectorAll('h1,h2,h3,h4,h5,.card-title,strong')]
      .map(e => (e.innerText||'').replace(/\s+/g,' ').trim()).filter(t => t.length > 2 && t.length < 45).slice(0, 12)`)) as string[];
  } catch {
    return [];
  }
}

/** control_room.click_card_button: the Configure of the "Control Room" card (not of another card). */
async function clickCardButton(page: Page, title: string): Promise<boolean> {
  await page.evaluate("() => document.querySelectorAll('[data-mb-cfg]').forEach(e => e.removeAttribute('data-mb-cfg'))");
  const info = (await page.evaluate(FIND_CARD_JS, title)) as { found: boolean };
  if (!info?.found) return false;
  try {
    await guardedClick(page.locator('[data-mb-cfg]').first(), `card:${title}`, false, { timeout: 6000 });
    await waitReady(page, 20000);
    return true;
  } catch {
    return false;
  }
}

/** control_room.open_control_room: Settings icon -> the Control Room card's Configure -> check it is the right panel. */
export async function openControlRoom(page: Page): Promise<boolean> {
  try {
    if ((await scan(page)).length > 50) return true; // already open (clicking Settings again would close it)
  } catch {
    /* not open */
  }
  await dismissModal(page);
  try {
    await click(page, 'nav.settings');
  } catch {
    try {
      await guardedClick(page.locator('a#aControlRoomSetting').first(), 'nav.settings', false, { timeout: 4000 });
    } catch {
      try {
        await goto(page, `${settings.BASE_URL}/dashboard`, false);
        await safeWait(page, 3000);
        await guardedClick(page.locator('a#aControlRoomSetting').first(), 'nav.settings', false, { timeout: 15000 });
      } catch (e) {
        throw new ControlRoomNotOpen(`Settings ka icon nahi mila: ${String((e as Error).message).split('\n')[0]}`);
      }
    }
  }
  await waitReady(page, 15000);
  if (!(await clickCardButton(page, 'Control Room'))) {
    if (!(await looksLikeControlRoom(page))) {
      throw new ControlRoomNotOpen(`Settings me 'Control Room' ka card nahi mila.\n  Ye card dikhe: ${JSON.stringify(await listCards(page))}\n  URL: ${page.url().split('?')[0]}`);
    }
  }
  if (!(await looksLikeControlRoom(page))) {
    throw new ControlRoomNotOpen(`Configure to daba, par Control Room nahi khula.\n  Screen par ye dikh raha hai: ${JSON.stringify(await heading(page))}\n  URL: ${page.url().split('?')[0]}`);
  }
  return true;
}

/** control_room._rows_live: wait for the rows (after a save the panel can open before its rows are drawn). */
export async function rowsLive(page: Page): Promise<Row[]> {
  let rows: Row[] = [];
  for (let attempt = 0; attempt < 8; attempt++) {
    await waitReady(page, 20000);
    rows = await scan(page);
    if (rows.length > 50) return rows;
    await safeWait(page, 1500);
    if (attempt === 4 && !rows.length) {
      try {
        await forceCloseModal(page);
        await goto(page, `${settings.BASE_URL}/dashboard`, false);
        await safeWait(page, 2500);
      } catch {
        /* ignore */
      }
      await openControlRoom(page);
    }
  }
  return rows;
}

// ---------------------------------------------------------------- set one control (CR:631)

interface Kind { tag: string; type: string; checked: boolean; options: string[]; now: string }

/** control_room._set_control: select by option text / tick a checkbox, the way a user does. */
export async function setControl(page: Page, css: string, want: string): Promise<{ ok: boolean; changed?: boolean; now?: string; why?: string }> {
  const info = (await page.evaluate(KIND_JS, css)) as Kind | null;
  if (!info) return { ok: false, why: 'element nahi mila' };
  const loc = page.locator(css).first();
  await assertSafe(loc, `controlroom:${css}`);
  if (info.tag === 'select') {
    if (!info.options.some((o) => o.toLowerCase() === String(want).toLowerCase())) {
      return { ok: false, why: `'${want}' vikalp nahi hai (${info.options.join(' / ')})` };
    }
    if (info.now.toLowerCase() === String(want).toLowerCase()) return { ok: true, changed: false, now: info.now };
    await loc.selectOption({ label: want });
    try {
      await loc.dispatchEvent('input');
      await loc.dispatchEvent('change');
      await loc.press('Tab');
    } catch {
      /* ignore */
    }
    await settle(page);
    return { ok: true, changed: true, now: want };
  }
  if (info.type === 'checkbox' || info.type === 'radio') {
    const target = ['yes', 'true', 'on', '1'].includes(String(want).toLowerCase());
    if (info.checked === target) return { ok: true, changed: false, now: target ? 'Yes' : 'No' };
    await loc.setChecked(target);
    await settle(page);
    return { ok: true, changed: true, now: target ? 'Yes' : 'No' };
  }
  return { ok: false, why: `<${info.tag}> badalna nahi aata` };
}

// ---------------------------------------------------------------- save (CR:757)

async function visibleWithin(loc: import('@playwright/test').Locator): Promise<boolean> {
  try {
    return (await loc.count()) > 0 && (await loc.isVisible());
  } catch {
    return false;
  }
}

/** control_room._save_setting: Esc -> "Save Changes ?" Save -> Reload, then wait for the app. Never throws. */
export async function saveSetting(page: Page): Promise<Record<string, unknown>> {
  forgetRows();
  const steps: Record<string, unknown> = { escape: false, save: false, reload: false };
  try {
    await page.keyboard.press('Escape');
    await safeWait(page, 900);
    steps.escape = true;
  } catch {
    /* ignore */
  }
  try {
    const yb = page.locator('div.modal-new #btnYes, .modal.show #btnYes').first();
    // Python: is_visible(timeout=1500), which Playwright treats as an immediate check
    if (await visibleWithin(yb)) {
      await guardedClick(yb, 'controlroom.save:#btnYes', true, { timeout: 6000 });
      await waitReady(page, 20000);
      steps.save = true;
    }
  } catch {
    /* ignore */
  }
  for (const label of steps.save ? [] : ['Save', 'Yes', 'Save Changes', 'Update']) {
    try {
      let b = page.getByRole('button', { name: label, exact: false }).first();
      if (!(await b.count())) b = page.getByText(label, { exact: true }).first();
      if (await visibleWithin(b)) {
        await guardedClick(b, `controlroom.save:${label}`, true, { timeout: 6000 });
        await waitReady(page, 20000);
        steps.save = true;
        break;
      }
    } catch {
      continue;
    }
  }
  for (const label of ['Reload', 'Refresh', 'Reload Now', 'OK']) {
    try {
      let b = page.getByRole('button', { name: label, exact: false }).first();
      if (!(await b.count())) b = page.getByText(label, { exact: true }).first();
      if (await visibleWithin(b)) {
        await guardedClick(b, `controlroom.reload:${label}`, true, { timeout: 8000 });
        steps.reload = true;
        break;
      }
    } catch {
      continue;
    }
  }
  if (steps.save) {
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      steps.reload = true;
    } catch {
      /* ignore */
    }
  } else {
    steps.note = 'no Save button after Esc: the app did not see the change (nothing was sent)';
  }
  try {
    await page.waitForLoadState('domcontentloaded', { timeout: 30000 });
  } catch {
    /* ignore */
  }
  await waitReady(page, 30000);
  return steps;
}

/** control_room.wait_app_back: menu links are there again after a reload. */
async function waitAppBack(page: Page, timeoutMs = 45000): Promise<boolean> {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const n = Number(await page.evaluate("() => document.querySelectorAll('a.menulink, #nav a').length"));
      if (n > 3) {
        await waitReady(page, 15000);
        return true;
      }
    } catch {
      /* reloading */
    }
    await safeWait(page, 700);
  }
  return false;
}

// ---------------------------------------------------------------- Configure-window settings (CR:1331-1448)

const xq = (s: string) => (!s.includes("'") ? `'${s}'` : !s.includes('"') ? `"${s}"` : 'concat(' + s.split("'").map((p) => `'${p}'`).join(`, "'", `) + ')');

interface CfgField { css: string; tag: string; label: string; value: string; options: string[] }

async function openRowConfigure(page: Page, rowLabel: string): Promise<boolean> {
  const rows = page.locator(`xpath=//div[contains(@class,'row')][./div[normalize-space()=${xq(rowLabel)}]][.//button[normalize-space()='Configure']]`);
  const n = Math.min(await rows.count(), 10);
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    if (!(await r.isVisible())) continue;
    const btn = r.locator("xpath=.//button[normalize-space()='Configure']").first();
    await btn.scrollIntoViewIfNeeded({ timeout: 5000 });
    await guardedClick(btn, `controlroom.configure:${rowLabel}`, true);
    for (let k = 0; k < 20; k++) {
      await safeWait(page, 250);
      const info = (await page.evaluate(CONFIG_FIELDS_JS)) as { fields?: CfgField[] } | null;
      if (info?.fields?.length) return true;
    }
    return false;
  }
  return false;
}

async function configField(page: Page, fieldLabel: string): Promise<CfgField> {
  const info = ((await page.evaluate(CONFIG_FIELDS_JS)) ?? {}) as { title?: string; fields?: CfgField[] };
  const want = normLabel(fieldLabel);
  const fields = info.fields ?? [];
  let hit = fields.filter((f) => normLabel(f.label) === want);
  if (!hit.length) hit = fields.filter((f) => want && (normLabel(f.label).includes(want) || want.includes(normLabel(f.label))));
  if (!hit.length) {
    throw new ControlRoomNotOpen(`No field ${JSON.stringify(fieldLabel)} in the ${JSON.stringify(info.title)} window. Fields: ${JSON.stringify(fields.map((f) => f.label))}`);
  }
  return hit[0];
}

export async function readConfigSetting(page: Page, rowLabel: string, fieldLabel: string): Promise<{ label: string; value: string; options: string[]; css: string }> {
  if (!(await openControlRoom(page))) throw new ControlRoomNotOpen('Control Room khul nahi paya');
  try {
    if (!(await openRowConfigure(page, rowLabel))) throw new ControlRoomNotOpen(`No Control Room row ${JSON.stringify(rowLabel)} with a Configure button`);
    const f = await configField(page, fieldLabel);
    return { label: `${rowLabel} > ${f.label}`, value: f.value, options: f.options, css: f.css };
  } finally {
    await forceCloseModal(page);
    await forceCloseModal(page);
  }
}

export interface SetResult { label: string; changed: boolean; from?: string; value: string }

async function setConfigSetting(page: Page, rowLabel: string, fieldLabel: string, want: string): Promise<SetResult> {
  await qa.requireTestCompany(page, `change setting ${rowLabel} > ${fieldLabel}`);
  if (!(await openControlRoom(page))) throw new ControlRoomNotOpen('Control Room khul nahi paya');
  let label = '';
  let before = '';
  try {
    if (!(await openRowConfigure(page, rowLabel))) throw new ControlRoomNotOpen(`No Control Room row ${JSON.stringify(rowLabel)} with a Configure button`);
    const f = await configField(page, fieldLabel);
    label = `${rowLabel} > ${f.label}`;
    before = f.value;
    if (before.trim().toLowerCase() === String(want).trim().toLowerCase()) return { label, changed: false, value: before };
    const res = await setControl(page, f.css, want);
    if (!res.ok) throw new ControlRoomNotOpen(`${JSON.stringify(label)} could not be set to ${JSON.stringify(want)}: ${res.why}`);
    const save = page.locator("xpath=(//ngb-modal-window | //div[contains(@class,'modal') and contains(@class,'show')])[last()]//button[contains(normalize-space(),'Save')]").first();
    if (await visibleWithin(save)) {
      // a Configure window with its own Save button
      await guardedClick(save, `controlroom.configure.save:${rowLabel}`, true);
      await safeWait(page, 1500);
      for (const txt of ['Yes', 'Ok', 'OK']) {
        const b = page.locator(`xpath=//ngb-modal-window//button[normalize-space()='${txt}']`);
        if ((await b.count()) && (await b.first().isVisible())) {
          await guardedClick(b.first(), `controlroom.configure.confirm:${txt}`, true);
          await safeWait(page, 1500);
          break;
        }
      }
      await waitAppBack(page);
    } else {
      // No Save of its own (ControlRoomSettingStockNegative, stock-negative-setting.html: only (click)close and
      // (change)modelChange). modelChange hands the value to the Control Room (controlRoomService.setSharedData, which
      // marks the panel changed); the window's close (X / Esc / F10) only closes it. The Control Room's own
      // Esc -> 'Save Changes ?' -> Yes -> Reload saves it, the same path as the panel's other settings.
      await forceCloseModal(page);
      await safeWait(page, 800);
      const yb = page.locator('div.modal-new #btnYes, .modal.show #btnYes').first();
      let saved: Record<string, unknown>;
      if (await visibleWithin(yb)) {
        // closing the window with Esc can already have asked 'Save Changes ?'
        forgetRows();
        await guardedClick(yb, 'controlroom.save:#btnYes', true, { timeout: 6000 });
        await waitReady(page, 20000);
        await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
        await waitReady(page, 30000);
        saved = { save: true, prompt: 'on window close' };
      } else {
        saved = await saveSetting(page);
      }
      if (!saved.save) {
        throw new ControlRoomNotOpen(`${JSON.stringify(label)}: the Control Room did not offer 'Save Changes' after the Configure window closed. Save flow: ${JSON.stringify(saved)}`);
      }
      await waitAppBack(page);
    }
  } finally {
    await forceCloseModal(page);
    await forceCloseModal(page);
  }
  const now = (await readConfigSetting(page, rowLabel, fieldLabel)).value;
  if (now.trim().toLowerCase() !== String(want).trim().toLowerCase()) {
    throw new ControlRoomNotOpen(`${JSON.stringify(label)}: asked ${JSON.stringify(want)}, after save it is ${JSON.stringify(now)}`);
  }
  await noteSetting(page, label, before, now, 'Control Room screen (Configure window)');
  return { label, changed: true, from: before, value: now };
}

// ---------------------------------------------------------------- read / set by label (CR:1222, CR:1253)

export interface ReadResult { label: string; value: string; options: string[]; css: string }

/** control_room.read_setting: the current value of one setting (cached rows / the app's copy / the screen). */
export async function readSetting(page: Page, label: string): Promise<ReadResult> {
  label = configWindowLabel(label);
  const cp = configPath(label);
  if (cp) {
    try {
      return await readConfigSetting(page, cp[0], cp[1]);
    } catch (e) {
      if (!String((e as Error).message).includes('with a Configure button')) throw e;
    }
  }
  const [lab, nth] = splitNth(label);
  const cached = await cachedRows(page);
  if (cached) {
    const r = pickRow(cached, lab, nth);
    return { label: r.label, value: r.value ?? '', options: r.options ?? [], css: r.css };
  }
  const q = await quickRows(page);
  if (q) {
    let r: Row | null = null;
    try {
      r = pickRow(q, lab, nth);
    } catch (e) {
      if (!(e instanceof ControlRoomNotOpen)) throw e;   // not in the API map: the screen below
    }
    if (r?._api) return { label: r.label, value: r.value ?? '', options: r.options ?? [], css: r.css };
  }
  if (!(await openControlRoom(page))) throw new ControlRoomNotOpen('Control Room khul nahi paya');
  let r: Row;
  try {
    const rows = await rowsLive(page);
    await rememberRows(page, rows);
    r = pickRow(rows, lab, nth);
  } finally {
    await forceCloseModal(page);
  }
  return { label: r.label, value: r.value ?? '', options: r.options ?? [], css: r.css };
}

const same = (a: unknown, b: unknown) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

/** control_room.set_setting (spec D.4): set ANY setting by its label, save, reload, read back. QA companies only. */
export async function setSetting(page: Page, label: string, want: string): Promise<SetResult> {
  await qa.requireTestCompany(page, `change setting ${JSON.stringify(label)}`);
  label = configWindowLabel(label);
  const cp = configPath(label);
  if (cp) {
    try {
      return await setConfigSetting(page, cp[0], cp[1], want);
    } catch (e) {
      if (!String((e as Error).message).includes('with a Configure button')) throw e;
    }
  }
  const [lab, nth] = splitNth(label);
  const cached = await cachedRows(page);
  if (cached) {
    try {
      const r = pickRow(cached, lab, nth);
      if (same(r.value, want)) return { label: r.label, changed: false, value: r.value ?? '' };
    } catch (e) {
      if (!(e instanceof ControlRoomNotOpen)) throw e;
    }
  }
  const q = await quickRows(page);
  let qr: Row | null = null;
  if (q) {
    // a setting the API map does not know (it was made in QA GST Chemist; other companies have other rows): the
    // screen below finds it (11-Dec-2026, "Patient & Doctor Name Y-must N-not" in QA Chemist)
    try {
      qr = pickRow(q, lab, nth);
    } catch (e) {
      if (!(e instanceof ControlRoomNotOpen)) throw e;
    }
  }
  if (qr) {
    const r = qr;
    if (r._api) {
      const before = r.value ?? '';
      if (same(before, want)) return { label: r.label, changed: false, value: before };
      if (isOneWay(r.label) && !switches.allowOneWay) {
        throw new SettingLocked(`${JSON.stringify(r.label)} cannot be turned back once changed (it converts the company's data), so the tool does not change it (${JSON.stringify(before)} -> ${JSON.stringify(want)}).`);
      }
      if ((r.options ?? []).includes(want.trim()) && (await quickSave(page, [[r.css, want.trim()]]))) {
        return { label: r.label, changed: true, from: before, value: want.trim() };
      }
    }
  }
  if (!(await openControlRoom(page))) throw new ControlRoomNotOpen('Control Room khul nahi paya');
  const r = pickRow(await rowsLive(page), lab, nth);
  const before = r.value ?? '';
  if (same(before, want)) {
    await forceCloseModal(page);
    return { label: r.label, changed: false, value: before };
  }
  if (isOneWay(r.label) && !switches.allowOneWay) {
    await forceCloseModal(page);
    throw new SettingLocked(`${JSON.stringify(r.label)} cannot be turned back once changed (it converts the company's data), so the tool does not change it (${JSON.stringify(before)} -> ${JSON.stringify(want)}). Set it by hand in a QA company made for it, or run with ALLOW_ONE_WAY_SETTINGS=1 after agreeing to it.`);
  }
  const res = await setControl(page, r.css, want);
  if (!res.ok) {
    await forceCloseModal(page);
    throw new ControlRoomNotOpen(`${JSON.stringify(r.label)} could not be set to ${JSON.stringify(want)}: ${res.why}`);
  }
  const msgsBefore = (await getToasts(page)).length;
  const saved = res.changed !== false ? await saveSetting(page) : { save: true };
  const toasts = (await getToasts(page)).slice(msgsBefore).map((t) => t.t);
  if (!(await openControlRoom(page))) throw new ControlRoomNotOpen('Control Room did not reopen to check the saved value');
  let now: string | null = null;
  try {
    const after = await rowsLive(page);
    now = after.find((x) => x.css === r.css)?.value ?? null;
    await rememberRows(page, after);
  } finally {
    await forceCloseModal(page);
  }
  if (!same(now, before)) await noteSetting(page, r.label, before, now, 'Control Room screen');
  if (!same(now, want)) {
    throw new ControlRoomNotOpen(`${JSON.stringify(r.label)}: asked ${JSON.stringify(want)}, after save it is ${JSON.stringify(now)}. App said: ${JSON.stringify(toasts.slice(0, 3))}. Save flow: ${JSON.stringify(saved)}`);
  }
  return { label: r.label, changed: true, from: before, value: now ?? '' };
}
