/**
 * The QA world in any MargBooks login (plan of 23-Dec-2026: "a new login or URL works by itself").
 *
 * The scripts expect the QA test companies of test-scripts/lib/qa_world.json. A login or URL that does not have one gets it
 * here, made like the one on the main QA login (business type, registration type, state), so a run never stops at
 * '0 companies named exactly "QA ..."' again:
 *   - qaCompany.switchCompany creates a missing catalogue company, then opens it (the first run that needs it);
 *   - the Studio's 'Prepare login' (studio_tools/prepareLogin.spec.ts) creates every missing one at once.
 * Only names in the catalogue are created, and every catalogue name starts with 'QA ' (the QA-only guard).
 * A login that cannot have another company (company limit, trial over) is not a failed test: EnvironmentNotReady
 * (BLOCKED) with MargBooks' own words.
 *
 * Create Company is MargBooks' CreateCompanyMasterComponent (/company, createcompanymaster.component.ts): compname
 * (min 5, max 60), address1 (min 5), BranchCode (made from the name), bustype (required), country + state
 * (typeaheads), pin (required for GST), comptype (2 = Registered needs gstin + gstinregdate); save posts company/save.
 * Registered companies get a TEST GSTIN (testData.gstin: the state code + a QA PAN + a correct check character), never
 * a real business's.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Page, Response } from '@playwright/test';
import { LIB_DIR, settings } from './config';
import { EnvironmentNotReady } from './errors';
import { safeWait } from './settle';

export type QaCompany = { bustype: number; comptype: number; state: string; statecode: string };
type World = { address: string; pin: Record<string, string>; companies: Record<string, QaCompany> };

const norm = (t: string) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');

let world: World | null = null;
export function qaWorld(): World {
  if (!world) world = JSON.parse(fs.readFileSync(path.join(LIB_DIR, 'qa_world.json'), 'utf-8')) as World;
  return world;
}

/** The catalogue entry of `name` (exact), or null: only these are ever created. */
export function catalogue(name: string): QaCompany | null {
  const n = norm(name);
  return n.startsWith('QA ') ? qaWorld().companies[n] ?? null : null;
}

/** May a run create missing QA companies? Yes, unless $QA_AUTO_COMPANY=0 (or a $COMPANY_MAP run maps names). */
export function autoCreateOn(): boolean {
  return String(process.env.QA_AUTO_COMPANY ?? '1') !== '0';
}

/** Every company this login can open (Organisation List, /user-company), read by scrolling the whole grid. */
export async function listCompanies(page: Page): Promise<string[]> {
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  const cells = page.locator('[role=row] [col-id="compname"]');
  await cells.first().waitFor({ timeout: 90000 });
  // the first cell is the header ("Organisation Name"): wait for real rows (a login with none keeps only the header)
  for (const t0 = Date.now(); Date.now() - t0 < 30000 && (await cells.count()) <= 1;) await safeWait(page, 300);
  const header = norm(await cells.first().innerText().catch(() => ''));
  const seen = new Set<string>();
  let still = 0;
  const viewport = page.locator('.ag-body-viewport, .ag-center-cols-viewport').first();
  for (let i = 0; i < 200 && still < 4; i++) {
    const before = seen.size;
    for (const t of await cells.allInnerTexts()) {
      const n = norm(t);
      if (n && n !== header && !/^organi[sz]ation name$/i.test(n)) seen.add(n);
    }
    still = seen.size === before ? still + 1 : 0;
    const moved = await viewport.evaluate((e) => {
      const top = e.scrollTop;
      e.scrollBy(0, Math.max(200, e.clientHeight - 40));
      return e.scrollTop !== top;
    }).catch(() => false);
    if (!moved && i > 0) still += 1;
    await safeWait(page, 250);
  }
  return [...seen].sort((a, b) => a.localeCompare(b));
}

/** MargBooks' words that mean this login cannot have one more company (not a test failure). */
// live 23-Dec-2026 (login 2): Create/F2 on the Organisation List answers 'Upgrade Plan Or Add More GSTIN In Add-On'
const LIMIT = /upgrade plan|add more gstin|limit|maximum|max\.? (no|number)|not allowed to create|upgrade|purchase (a )?plan|subscription|trial (period )?(is )?(over|expired)|plan has expired|renew/i;

/** The toast / alert texts on screen now (MargBooks answers a refused save there). */
async function messages(page: Page): Promise<string> {
  const loc = page.locator('#toast-container, .toast-message, .swal2-html-container, .swal2-title, ngb-modal-window, .modal.show, .alert');
  const out: string[] = [];
  const n = Math.min(await loc.count().catch(() => 0), 8);
  for (let i = 0; i < n; i++) {
    const t = norm(await loc.nth(i).innerText({ timeout: 500 }).catch(() => ''));
    if (t) out.push(t);
  }
  return [...new Set(out)].join(' | ');
}

/** dd/mm/yyyy of a date */
const dmy = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

/**
 * Create the catalogue company `name` in this login (it is not there: the caller checked). Waits for MargBooks'
 * company/save answer, then for the company in the Organisation List.
 * Throws EnvironmentNotReady (BLOCKED) when MargBooks refuses one more company for this login.
 */
export async function createQaCompany(page: Page, name: string, log: (m: string) => void = (m) => console.log(m),
  opts: { dry?: string } = {}): Promise<Made> {
  const rec = catalogue(name);
  if (!rec) throw new Error(`${JSON.stringify(name)} is not a QA company of test-scripts/lib/qa_world.json: it is never created`);
  const w = qaWorld();
  const { gstin } = await import('./testData');
  log(`  [company] ${name} is not in this login: creating it like the main QA login's (business type ${rec.bustype}, ${rec.state})`);

  const made: Made = { asBranch: false, parent: '' };
  let saved: { ok: boolean; text: string } | null = null;
  const onResp = async (r: Response) => {
    if (r.request().method() !== 'POST' || !/\/company\/save\b/i.test(r.url())) return;
    let text = '';
    try { text = await r.text(); } catch { /* no body */ }
    let ok = r.ok();
    try {
      const j = JSON.parse(text) as Record<string, unknown>;
      let st = j.status ?? j.Status ?? j.IsSuccess ?? j.isSuccess ?? j.StatusCode ?? j.statusCode;
      // live 23-Dec-2026 (branch save): {"status": {"status": "1", "httpstatuscode": "200", "recguid": ...}}
      if (st && typeof st === 'object') st = (st as Record<string, unknown>).status ?? (st as Record<string, unknown>).httpstatuscode;
      if (st !== undefined) ok = ok && (st === 1 || st === true || st === '1' || st === 200 || st === '200');
    } catch { /* not JSON */ }
    saved = { ok, text: text.slice(0, 400) };
  };
  page.on('response', onResp);
  try {
    // live 23-Dec-2026: /company opened straight answers 'Oops! You are not authorized.'; the way in is the
    // Organisation List's Create/F2 button (it shows the plan popup instead when the login has no room)
    await listCompanies(page);
    await page.getByRole('button', { name: /Create\s*\/\s*F2/i }).first().click();
    const f = (c: string) => page.locator(`[formcontrolname="${c}"]`).first();
    // live 31-Dec-2026 (premargbooks.com, a login without multi-branch access): Create/F2 first opens a 'Clone
    // Organisation' popup: 'Add New Organization' (the full Create Company form at /companymaster/company, the one
    // filled below) or 'Clone Organization' (copies another organisation's settings: name, organisation to clone,
    // trade, branch code, financial year and option tiles, F10 Clone -> Company/clonesave). A QA company needs its own
    // registration type, GSTIN and state, which only the full form sets, and its settings come from the QA put-back
    // (qa_baseline) anyway: always Add New Organization.
    const addNew = page.locator('button, a').filter({ hasText: /Add\s+New\s+Organi[sz]ation/i }).first();
    for (const t0 = Date.now(); Date.now() - t0 < 60000;) {
      if (await f('compname').isVisible().catch(() => false)) break;
      if (await addNew.isVisible().catch(() => false)) {
        log(`  [company] 'Clone Organisation' popup: choosing Add New Organization`);
        await addNew.click().catch(() => undefined);
        await safeWait(page, 1000);
        continue;
      }
      const refused = await messages(page);
      if (LIMIT.test(refused)) {
        // live 23-Dec-2026 (books1): the organisation limit of the plan is reached, but MargBooks keeps no limit on
        // branches (companymaster.component.ts: the branch limit is commented out) and Master > Branch Master opens the
        // same Create form at /companymaster/branch: the QA company is made there, under this login's organisation
        made.asBranch = true;
        made.parent = await selectedCompany(page);
        made.limit = refused.slice(0, 200);
        log(`  [company] no room for another organisation (${refused.slice(0, 80)}): creating ${name} as a branch of ${made.parent || 'the open organisation'}`);
        await page.keyboard.press('Escape').catch(() => undefined);
        await page.goto(settings.BASE_URL + '/companymaster/branch', { waitUntil: 'domcontentloaded' });
        for (const t1 = Date.now(); Date.now() - t1 < 60000;) {
          if (await f('compname').isVisible().catch(() => false)) break;
          // live 31-Dec-2026 (premargbooks.com): a login without multi-branch access is sent from Branch Master to
          // Manage Subscription ('Your plan has expired'): no branch can be made there
          if (/managesubscription/i.test(page.url())) {
            throw new EnvironmentNotReady(`This MargBooks login cannot have another organisation and has no multi-branch access (Branch Master opened Manage Subscription: ${(await messages(page)).slice(0, 120) || 'plan expired'}); ${name} not created. Make it by hand or use a login with room.`);
          }
          const again = await messages(page);
          if (LIMIT.test(again)) throw new EnvironmentNotReady(`This MargBooks login cannot have another company or branch (${name} not created): ${again}`);
          await safeWait(page, 500);
        }
        break;
      }
      await safeWait(page, 500);
    }
    await f('compname').waitFor({ timeout: 5000 });

    await f('compname').fill(name);
    await f('compname').press('Tab');                     // its blur makes the Branch Code (createBranchCode)
    await safeWait(page, 600);
    await pickSelect(page, 'bustype', String(rec.bustype), `business type ${rec.bustype}`);
    await f('address1').fill(w.address);
    await typeahead(page, '[formcontrolname="modelState"], #ddlstate', rec.state);   // #ddlstate: the branch form's
    const pin = w.pin[rec.statecode];
    if (pin && (await f('pin').isVisible().catch(() => false))) await f('pin').fill(pin);
    // the branch form keeps 'Comp. Reg. Type' (More Info > Tax Detail) disabled until its 'More Info' box is ticked
    const more = page.locator('input[type=checkbox][formcontrolname="isMoreInfo"]').first();
    if ((await more.isVisible().catch(() => false)) && !(await more.isChecked().catch(() => true))) {
      await more.check();
      await safeWait(page, 600);
    }
    await pickSelect(page, 'comptype', String(rec.comptype), `registration type ${rec.comptype}`);
    await safeWait(page, 500);
    const gst = f('gstin');
    if (rec.comptype === 2 && (await gst.isVisible().catch(() => false)) && (await gst.isEnabled().catch(() => false))) {
      // a TEST GSTIN: the company's state code + a QA PAN made from its name + the check character (testData.gstin)
      const pan = qaPan(name);
      await gst.fill(gstin(rec.statecode, pan));
      await gst.press('Tab');
      // Reg. Date: formcontrolname gstinregdate, or (live 23-Dec-2026, branch form) the mat-datepicker #txtregdate, dd-mm-yyyy
      const reg = page.locator('[formcontrolname="gstinregdate"]:visible, #txtregdate:visible').first();
      if (await reg.isVisible().catch(() => false)) {
        const d = dmy(new Date(2017, 6, 1)).replace(/\//g, '-');   // the earliest date the form allows (2017-07-01)
        await reg.click();
        await reg.fill('');
        await reg.pressSequentially(d, { delay: 50 });
        await reg.press('Tab');
        await safeWait(page, 300);
        log(`  [company] Reg. Date: ${await reg.inputValue().catch(() => '?')}`);
      }
      const panBox = f('itpanno');                           // the PAN is the GSTIN's characters 3-12
      if ((await panBox.isVisible().catch(() => false)) && (await panBox.isEnabled().catch(() => false)) && !(await panBox.inputValue().catch(() => ''))) {
        await panBox.fill(pan);
      }
    }
    await safeWait(page, 500);
    if (opts.dry) {                                         // look only: what the form holds now, nothing saved
      fs.mkdirSync(opts.dry, { recursive: true });
      await page.screenshot({ path: path.join(opts.dry, 'filled.png'), fullPage: true });
      const ctrls = await page.locator('[formcontrolname]').evaluateAll((es) => es.map((e) => ({
        fc: e.getAttribute('formcontrolname'), tag: e.tagName, vis: !!(e as HTMLElement).offsetParent,
        val: (e as HTMLInputElement).value, invalid: e.classList.contains('ng-invalid'),
        opts: e.tagName === 'SELECT' ? [...(e as HTMLSelectElement).options].map((o) => `${o.value}=${o.text}`).slice(0, 30) : undefined })));
      const bad = await page.locator('.invalid-feedback:visible, .text-danger:visible, mat-error:visible').allInnerTexts().catch(() => []);
      const dates = await page.locator('input').evaluateAll((es) => es.filter((e) => /DD|date/i.test(e.outerHTML)).map((e) => ({
        vis: !!(e as HTMLElement).offsetParent, val: (e as HTMLInputElement).value, dis: (e as HTMLInputElement).disabled,
        html: e.outerHTML.slice(0, 400), parent: (e.parentElement?.parentElement?.outerHTML || '').slice(0, 300) })));
      fs.writeFileSync(path.join(opts.dry, 'filled.json'), JSON.stringify({ url: page.url(), bad, ctrls, dates }, null, 1));
      log(`  [company] dry run: form filled for ${name}, not saved`);
      return made;
    }
    await page.keyboard.press('F10');                       // Save (the form's F10, as every MargBooks master)
    for (const t0 = Date.now(); Date.now() - t0 < 120000;) {
      await safeWait(page, 1000);
      const s = saved as { ok: boolean; text: string } | null;
      if (s && s.ok) break;
      const msg = await messages(page);
      if (LIMIT.test(msg) || (s && LIMIT.test(s.text))) {
        throw new EnvironmentNotReady(`This MargBooks login cannot have another company (${name} not created): ${msg || s?.text}`);
      }
      if (s && !s.ok) throw new Error(`MargBooks did not save the company ${name}: ${msg || s.text}`);
      const bad = await page.locator('.invalid-feedback:visible, .text-danger:visible, mat-error:visible').allInnerTexts().catch(() => []);
      if (Date.now() - t0 > 20000 && !s && bad.length) throw new Error(`Create Company for ${name} stopped at: ${bad.map(norm).filter(Boolean).join(' | ')}`);
    }
    if (!(saved as { ok: boolean } | null)?.ok) throw new Error(`MargBooks did not answer the save of the company ${name} in 2 minutes`);
  } finally {
    page.off('response', onResp);
  }
  // it is in the Organisation List now? (the list is read again by the caller to open it)
  for (let i = 0; i < 3; i++) {
    await safeWait(page, 2000);
    if ((await listCompanies(page)).includes(name)) {
      log(`  [company] ${name} created${made.asBranch ? ` (a branch of ${made.parent || 'the open organisation'})` : ''}`);
      return made;
    }
  }
  throw new Error(`The company ${name} was saved but is not in the Organisation List`);
}

/** What createQaCompany did: a branch (the plan's organisation limit was reached) of `parent`, or an organisation. */
export type Made = { asBranch: boolean; parent: string; limit?: string };

/** The organisation open now (MargBooks keeps it in localStorage: LoggedInUserInfo.SelectedCompany). */
export async function selectedCompany(page: Page): Promise<string> {
  return page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (!k.includes('LoggedInUserInfo')) continue;
      try { return String(JSON.parse(localStorage.getItem(k) || '{}')?.SelectedCompany?.compname || ''); } catch { return ''; }
    }
    return '';
  }).catch(() => '');
}

/** MargBooks' own banner when the login's plan or trial is over ('Your 7-day free trial has expired'), or ''. */
export async function planBanner(page: Page): Promise<string> {
  const t = norm(await page.locator('body').innerText().catch(() => ''));
  const m = t.match(/(your\s+[\w-]+\s+)?(free trial has expired|trial (period )?(is )?(over|expired)|subscription (has )?expired|plan (has )?expired)/i);
  return m ? norm(m[0]) : '';
}

/** A test PAN for a QA company (5 letters, 4 digits, a letter; 4th letter C = company), the same for the same name. */
export function qaPan(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return `AAQC${A[h % 26]}${String(h % 10000).padStart(4, '0')}${A[(h >>> 5) % 26]}`;   // >>> : h is unsigned
}

/** Pick the option with value `value` in the select `control` (an Angular reactive select). */
async function pickSelect(page: Page, control: string, value: string, what: string): Promise<void> {
  const sel = page.locator(`select[formcontrolname="${control}"]`).first();
  if (!(await sel.isVisible().catch(() => false))) return;
  const values = await sel.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  const hit = values.find((v) => v === value || v.endsWith(`: ${value}`));    // Angular [ngValue] writes "2: 3"
  if (!hit) throw new Error(`Create Company: no ${what} in its list (options ${values.join(', ')})`);
  for (let i = 0; i < 20 && !(await sel.isEnabled().catch(() => false)); i++) await safeWait(page, 250);
  if (!(await sel.isEnabled().catch(() => false))) {
    if ((await sel.inputValue().catch(() => '')) === hit) return;      // fixed by MargBooks, and already the right one
    throw new Error(`Create Company: the ${what} box is locked at ${await sel.inputValue().catch(() => '?')} (wanted ${hit})`);
  }
  await sel.selectOption(hit);
  await sel.dispatchEvent('change');
}

/** Type `text` in the typeahead `control` and take the suggestion that is exactly it. */
async function typeahead(page: Page, selector: string, text: string): Promise<void> {
  const box = page.locator(selector).first();
  if (!(await box.isVisible().catch(() => false))) return;
  if (norm(await box.inputValue().catch(() => '')).toLowerCase() === text.toLowerCase()) return;
  await box.fill('');
  await box.pressSequentially(text.slice(0, 5), { delay: 60 });
  const opt = page.locator('ngb-typeahead-window button, .dropdown-menu.show button, [role=listbox] [role=option]')
    .filter({ hasText: new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i') });
  await opt.first().waitFor({ timeout: 15000 });
  await opt.first().click();
  await safeWait(page, 400);
}
