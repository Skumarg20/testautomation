// TC_ABHA_029: Patient master grid (chemist + 4426)   (P2; QA Chemist)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Code (not live): patientmaster.component.ts:323-331,339-344 (column "Abha Status"), template-abha-text-color.ts:5-18
// ("Active" in #169162 = rgb(22, 145, 98) when IsAbhaStatus is true, blank otherwise).
// Test data the script makes itself (the sheet's precondition "one patient with an ABHA linked and one without"):
//  - QA_PatNoAbha_029_<time>: a new patient, nothing linked;
//  - QA_PatAbha_029_<time>: a new patient with ONE FAKE ABHA row (ABHA no. 00-0000-0000-0000, address qa_test01, status 1)
//    written with MedicalPrescription/SaveAbhadetails, the same MargBooks call and body the app's own AbhaAddressComponent
//    (UpdateBill) sends after an ABHA link; the call also writes PatientMaster (code KB: api writes dbo.PatientMaster).
//    No ABDM / national gateway call is made: the row is only in the QA company's own tables.
// API data notes (UNVERIFIED, no live run): the call reuses the signed headers of the app's own last gateway call (as
// lib/crApi.ts does; never logged); the API address is the one the app uses for MedicalPrescription/* (or its gateway
// base); userlinkid / username come from the body the app posted when the patient was saved; the patient's linkid from
// the JSON the patient list received. QUESTION: does SaveAbhadetails set PatientMaster.IsAbhaStatus (the grid's Active)?
// SAFETY: every ABDM / ABHA gateway request and any OTP / SMS / mail / WhatsApp send is ABORTED by the script.
// Setting: Control Room 'Patient Master' = Yes (ensureSetting, as masters/TC_CHEM_079); field 4426 is only READ.
// Destructive: creates two patients and one fake PatientAbhaDetails row in QA Chemist (no patient delete is known).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

// ---- local helpers (lib has no ABHA helper) ----
const CO = 'QA Chemist';
const CARD_URL = '/abha/patient/card/download';
/** ABDM / ABHA gateway calls and any OTP / SMS / mail / WhatsApp send: aborted and counted. */
const ABDM = /\/api\/(enrollment|abhagateway)\/|abdm|ndhm|healthid|(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp)|whatsapp/i;
const fc = (n: string) => `[formcontrolname="${n}"]`;
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOW = 'abcdefghijklmnopqrstuvwxyz';
const btn = (text: string) => `xpath=(//button[translate(normalize-space(.),"${LOW}","${UP}")="${text.toUpperCase()}"])[1]`;
const btnWith = (text: string) => `xpath=(//button[contains(translate(normalize-space(.),"${LOW}","${UP}"),"${text.toUpperCase()}")])[1]`;

async function blockAbdm(app: App): Promise<string[]> {
  const hits: string[] = [];
  await app.page.context().route(ABDM, async (route) => {
    hits.push(`${route.request().method()} ${route.request().url().split('?')[0]}`);
    await route.abort('blockedbyclient');
  });
  return hits;
}
/** Requests other than the session-token call made when the screen opens (OTP / card / enrolment calls). */
const sentCalls = (hits: string[]) => hits.filter((h) => !/getsessiontoken/i.test(h));

/** Step 1: QA Chemist, and its field 4426 'Abha Id for pharmacy store' is filled (read only, never changed). */
async function chemistWith4426(app: App): Promise<void> {
  await app.useCompany(CO);
  let value = '';
  try {
    value = String((await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value ?? '');
  } catch (e) {
    await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
  }
  expect(value.trim(), "precondition: QA Chemist's field 4426 'Abha Id for pharmacy store' is filled").not.toBe('');
}

// ---- patient master and MargBooks API helpers (local: lib has none) ----
const PATIENTS = '/chemist/patient';
/** The sheet's obviously fake ABHA values (never a real person's). */
const FAKE_ABHA_NO = '00-0000-0000-0000';
const FAKE_ABHA_ADDRESS = 'qa_test01';
const patRow = (name: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;

async function patientList(app: App, search?: string): Promise<void> {
  await os.home(app);
  await app.goto(PATIENTS, { note: 'Master > Patient (/chemist/patient)' });
  await app.sleep(4);
  if (search) {
    await app.fill('#SearchBox', search, { note: `Search ${search}` });
    await app.sleep(4);
  }
}

/** Create patient `name` on Master > Patient (F2, Create Patient, F10), as masters/TC_CHEM_086 does. */
async function createPatient(app: App, name: string, mobile = '{{mobile}}'): Promise<void> {
  await patientList(app);
  await app.press('F2', { note: 'F2: add patient' });
  await app.waitText('Create Patient');
  await app.sleep(2);
  await app.fill('#txtMobileNo', mobile, { insideModal: true, note: 'Patient mobile (a test number)' });
  await app.press('Tab', { target: '#txtMobileNo' });
  await app.sleep(1.5);
  await app.fill('#txtName', name, { insideModal: true, note: `Patient ${name}` });
  await app.press('F10', { note: 'Save' });
  await app.waitText('Record Saved Successfully', { note: "'Record Saved Successfully'" });
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Create Patient' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Text (and colour) of the column headed `header` in the grid row of patient `name`. */
async function cell(app: App, name: string, header: RegExp): Promise<{ text: string; color: string; found: boolean }> {
  return app.page.evaluate(([n, src]) => {
    const re = new RegExp(src, 'i');
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    if (!head) return { text: '(no such column)', color: '', found: false };
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => [...r.querySelectorAll('[col-id]')]
      .some((c) => ((c as HTMLElement).innerText || '').trim() === n));
    if (!row) return { text: '(no such row)', color: '', found: false };
    const c = [...document.querySelectorAll(`[role=row][row-index="${row.getAttribute('row-index')}"] [col-id="${head.getAttribute('col-id')}"]`)].pop() as HTMLElement | undefined;
    if (!c) return { text: '', color: '', found: true };
    let leaf: HTMLElement = c;
    while (leaf.firstElementChild && (leaf.firstElementChild as HTMLElement).innerText?.trim()) leaf = leaf.firstElementChild as HTMLElement;
    return { text: (c.innerText || '').trim(), color: getComputedStyle(leaf).color, found: true };
  }, [name, header.source] as [string, string]).catch(() => ({ text: '', color: '', found: false }));
}

/** What the app itself sends: the signed headers of its gateway calls (memory only, NEVER logged), the API base, the
 *  JSON bodies it posts and the JSON it gets back. */
interface ApiWatch {
  hdr: Record<string, string> | null; gw: string; mp: string; posts: Record<string, unknown>[]; json: unknown[];
  urls: string[];
}
const HDR_SKIP = new Set(['content-length', 'host', 'connection', 'accept-encoding', 'cookie', 'origin', 'sec-fetch-site',
  'sec-fetch-mode', 'sec-fetch-dest', 'content-type']);

function watchApi(app: App): ApiWatch {
  const w: ApiWatch = { hdr: null, gw: '', mp: '', posts: [], json: [], urls: [] };
  app.page.on('request', (r) => {
    try {
      if (!['xhr', 'fetch'].includes(r.resourceType())) return;
      const url = r.url();
      const mp = /^(https?:\/\/.*?\/)MedicalPrescription\//i.exec(url);
      if (mp) { w.mp = mp[1]; w.urls.push(url); }
      const h = r.headers();
      const g = /^(https?:\/\/[^/]*gateway[^/]*\/v[\d.]+\/)/i.exec(url);
      if (g && 'complinkid' in h && 'authorization' in h) {
        const keep: Record<string, string> = {};
        for (const [k, v] of Object.entries(h)) if (!HDR_SKIP.has(k.toLowerCase()) && !k.startsWith(':')) keep[k] = v;
        w.hdr = keep;
        w.gw = g[1];
      }
      if (r.method() === 'POST') {
        const b = r.postDataJSON() as unknown;
        if (b && typeof b === 'object' && !Array.isArray(b)) w.posts.push(b as Record<string, unknown>);
        if (w.posts.length > 200) w.posts.splice(0, 100);
      }
    } catch { /* not JSON */ }
  });
  app.page.on('response', async (resp) => {
    try {
      if (!/json/i.test(resp.headers()['content-type'] ?? '')) return;
      w.json.push(await resp.json());
      if (w.json.length > 200) w.json.splice(0, 100);
    } catch { /* ignore */ }
  });
  return w;
}

/** The company linkid the headers are for (complinkid header is base64 of it). */
function headerCompany(hdr: Record<string, string> | null): number {
  if (!hdr?.complinkid) return 0;
  let t = '';
  try { t = Buffer.from(hdr.complinkid, 'base64').toString('utf-8').trim(); } catch { t = ''; }
  const n = Number(/^\d+$/.test(t) ? t : hdr.complinkid);
  return Number.isFinite(n) ? n : 0;
}

/** Wait until the app made a signed call for company `notFor` != the one it was before (after a company switch). */
async function freshHeaders(app: App, w: ApiWatch, notFor = 0): Promise<Record<string, string>> {
  for (let i = 0; i < 30 && (!w.hdr || headerCompany(w.hdr) === notFor || !headerCompany(w.hdr)); i++) {
    if (i === 10) await os.home(app);
    await app.page.waitForTimeout(1000);
  }
  expect(w.hdr, 'the app made a signed gateway call (its headers are reused, never logged)').toBeTruthy();
  expect(headerCompany(w.hdr), 'the headers are for the company now open').not.toBe(notFor);
  return { ...w.hdr! };
}

/** The linkid of the record whose fields hold exactly `name`, from the JSON the app received. */
function linkidOf(w: ApiWatch, name: string): number {
  const stack: unknown[] = [...w.json];
  while (stack.length) {
    const x = stack.pop();
    if (Array.isArray(x)) stack.push(...x);
    else if (x && typeof x === 'object') {
      const o = x as Record<string, unknown>;
      if (Object.values(o).some((v) => typeof v === 'string' && v.trim() === name)) {
        const k = Object.keys(o).find((key) => /^(patient)?linkid$/i.test(key));
        if (k && Number(o[k]) > 0) return Number(o[k]);
      }
      stack.push(...Object.values(o));
    }
  }
  return 0;
}

/** userlinkid / username / userlogindetaillinkid from a JSON body the app itself posted (the patient save). */
function userOf(w: ApiWatch): { userlinkid: number; username: string; userlogindetaillinkid: number } {
  const pick = (o: Record<string, unknown>, k: string) => o[Object.keys(o).find((x) => x.toLowerCase() === k) ?? ''];
  const b = [...w.posts].reverse().find((o) => Number(pick(o, 'userlinkid')) > 0 && String(pick(o, 'username') ?? '').trim());
  expect(b, 'a body the app posted carries userlinkid and username').toBeTruthy();
  return {
    userlinkid: Number(pick(b!, 'userlinkid')), username: String(pick(b!, 'username')),
    userlogindetaillinkid: Number(pick(b!, 'userlogindetaillinkid') ?? 0) || 0,
  };
}

interface ApiReply { http: number; status: string; data: unknown; text: string }

/** One MargBooks API call (MedicalPrescription/...) with the app's own signed headers `hdr`. */
async function api(app: App, w: ApiWatch, hdr: Record<string, string>, method: 'GET' | 'POST', path: string, body?: unknown): Promise<ApiReply> {
  const base = w.mp || w.gw;
  expect(base, 'the MargBooks API address is known from the app\'s own calls').toBeTruthy();
  const url = base + path;
  const resp = method === 'GET'
    ? await app.page.request.get(url, { headers: hdr, timeout: 60000 })
    : await app.page.request.post(url, { data: JSON.stringify(body ?? {}), headers: { ...hdr, 'content-type': 'application/json' }, timeout: 60000 });
  const text = await resp.text();
  let j: Record<string, unknown> = {};
  try { j = JSON.parse(text) as Record<string, unknown>; } catch { j = {}; }
  const st = (j.status ?? j.Status) as Record<string, unknown> | undefined;
  return { http: resp.status(), status: String(st?.status ?? st?.Status ?? ''), data: j.Data ?? j.data, text: text.slice(0, 400) };
}

/** GET MedicalPrescription/GetPatientAbhaDetails for `patient` with headers `hdr`: the rows. */
async function abhaRows(app: App, w: ApiWatch, hdr: Record<string, string>, patient: number): Promise<{ reply: ApiReply; rows: unknown[] }> {
  const reply = await api(app, w, hdr, 'GET', `MedicalPrescription/GetPatientAbhaDetails?patientLinkId=${patient}`);
  return { reply, rows: Array.isArray(reply.data) ? reply.data : [] };
}

/** The body the app's own AbhaAddressComponent.UpdateBill posts to MedicalPrescription/SaveAbhadetails, with the sheet's
 *  fake ABHA values (dob / gender are left out: only an ABDM profile has them). */
function abhaBody(w: ApiWatch, complinkid: number, patient: number, name: string, status = 1): Record<string, unknown> {
  return {
    ActionType: 'A', complinkid, ...userOf(w), abhano: FAKE_ABHA_NO, abhaaddress: FAKE_ABHA_ADDRESS, abhastatus: status,
    patientlinkid: patient, name,
  };
}

test('Patient master grid (chemist + 4426)',
  { tag: ['@TC_ABHA_029', '@p2', '@abha', '@patient'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_029', createsData: true });
  const hits = await blockAbdm(app);
  const w = watchApi(app);
  const withAbha = os.freshName('QA_PatAbha_029');
  const noAbha = os.freshName('QA_PatNoAbha_029');

  try {
    await test.step('1. Log in and select company QA Chemist (field 4426 filled)', async () => {
      await chemistWith4426(app);
      await app.ensureSetting('Patient Master = Yes');
      // test data: one patient without an ABHA, one with a fake ABHA row (see the header)
      await createPatient(app, noAbha);
      await createPatient(app, withAbha);
      await patientList(app, withAbha);
      if (app.failed) return;
      const pid = linkidOf(w, withAbha);
      expect(pid, `the linkid of ${withAbha} (from the patient list the app loaded)`).toBeGreaterThan(0);
      const hdr = await freshHeaders(app, w);
      const r = await api(app, w, hdr, 'POST', 'MedicalPrescription/SaveAbhadetails', abhaBody(w, headerCompany(hdr), pid, withAbha, 1));
      await app.note(`SaveAbhadetails (fake ABHA for ${withAbha}): http ${r.http}, status ${r.status}`);
      expect(r.status, 'the fake ABHA row is saved (status 1)').toBe('1');
    });

    await test.step('2. Open Master > Patient (route /chemist/patient)', async () => {
      await patientList(app);
      await app.assertVisible('.ag-header-cell >> nth=0', { note: 'the patient grid is shown' });
    });

    await test.step('3. Find the column "Abha Status" in the grid', async () => {
      if (app.failed) return;
      const heads = (await app.page.locator('.ag-header-cell').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
      await app.note(`patient grid columns: ${JSON.stringify(heads)}`);
      expect(heads.some((h) => /^Abha Status$/i.test(h)), 'Column "Abha Status" is shown').toBe(true);
    });

    await test.step('4. Look at the row of the patient with an ABHA', async () => {
      await patientList(app, withAbha);
      if (app.failed) return;
      const c = await cell(app, withAbha, /^Abha Status$/);
      await app.note(`${withAbha}: Abha Status "${c.text}" colour ${c.color}`);
      await app.screenshot('TC_ABHA_029_with');
      expect(c.found, `${withAbha} is listed`).toBe(true);
      expect(c.text, 'Patient with ABHA (IsAbhaStatus true): "Active"').toBe('Active');
      expect(c.color, '"Active" in green (#169162)').toBe('rgb(22, 145, 98)');
    });

    await test.step('5. Look at the row of the patient without an ABHA', async () => {
      await patientList(app, noAbha);
      if (app.failed) return;
      const c = await cell(app, noAbha, /^Abha Status$/);
      await app.note(`${noAbha}: Abha Status "${c.text}"`);
      await app.screenshot('TC_ABHA_029_without');
      expect(c.found, `${noAbha} is listed`).toBe(true);
      expect(c.text, 'Patient without ABHA: the cell is blank').toBe('');
      expect(sentCalls(hits), 'no ABDM / OTP call was made').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await app.page.context().unroute(ABDM).catch(() => undefined);
    });
  }
});
