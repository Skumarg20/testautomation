/**
 * parentLedgerSteps.ts - steps of the Parent Ledger sheet (D:\parentledger28_12.xlsx, specs TC_PLG_001..022).
 *
 * What the code says (code-kb, 28-Dec-2026):
 *  - createledger.component.html: `<div class="form-group row mx-0" *ngIf="isLedgerRequired"> <label>Parent Ledger</label>
 *    <marg-autocomplete ... id ddlParentLedger [dataList]="ddl.ParentAccountGroup">`.
 *  - createledger.component.ts:334: isLedgerRequired = Control Room field 4596 'Parent Ledger Required' == "T", set ONCE
 *    in ngOnInit. There is no account-group check (ParentLedger_Functional_Specification.md: "This is not an
 *    Account-Group check"); isParentLedgerRequired() is dead code.
 *  - getParentLedger(accountGroupFixedId) runs on an Account Group change: the candidate list = ledgers of the SAME
 *    group (fixedID); the shown parent is reset to the match of the form value parentledgerlinkid (which is not cleared).
 * So the sheet's rule (Parent Ledger only for Sundry Debtors / Creditors and their subgroups) needs the setting on;
 * every case sets 'Parent Ledger Required = Yes' and the fixture puts the old value (No) back.
 *
 * Live (probe 28-Dec-2026, books6, ajay, QA GST Billing General): with the setting Yes the Create Party form shows the
 * label 'Parent Ledger' and input#ddlParentLedger (placeholder 'Search here..'), no new login needed.
 */
import { expect } from './fixtures';
import type { App } from './app';
import * as os from './outstandingSteps';

export const COMPANY = 'QA GST Billing General';   // = os.COMPANY; written out so tools/pool-run.mjs takes its company lock
export const PARENT = '#ddlParentLedger';
export const PARENT_LABEL = 'xpath=//label[starts-with(normalize-space(),"Parent Ledger")]';
const M = 'ngb-modal-window';
const YES = `${M} #btnYes >> visible=true`;
const SEARCH = 'input[placeholder="Search here.."]';
const OPTION = (t: string) => `xpath=(//ngb-typeahead-window//button[normalize-space()="${t}"] | //*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"])[1]`;
const OPTIONS = 'ngb-typeahead-window button, [role="listbox"] [role="option"]';

/** Fixed QA test data of this sheet (made when missing, reused by every rerun). */
export const DEBTOR_SUB = 'QA_PLG_Debtor_Sub';
export const DEBTOR_SUB2 = 'QA_PLG_Debtor_Sub2';
export const CREDITOR_SUB = 'QA_PLG_Creditor_Sub';
export const CREDITOR_SUB2 = 'QA_PLG_Creditor_Sub2';
export const PARENT_DEBTOR = 'QA_PLG_Parent_Debtor';
export const PARENT_CREDITOR = 'QA_PLG_Parent_Creditor';

const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const mobile = () => `9${String(Date.now()).slice(-9)}`;
const blur = async (app: App) => {
  await app.page.locator('xpath=//label[starts-with(normalize-space(),"Party Name") or starts-with(normalize-space(),"Ledger Name")]')
    .first().click({ timeout: 3000 }).catch(() => undefined);
  await app.page.waitForTimeout(600);
};

// ------------------------------------------------------------------------------------------------ setting

/** Open the QA company (named enterCompany so tools/pool-run.mjs sees the company and locks it for the run). */
export async function enterCompany(app: App, name = COMPANY): Promise<void> {
  await app.useCompany(name);
  halt(app);
}

/** Control Room 'Parent Ledger Required' = Yes (the fixture puts the old value back at the end). */
export async function parentLedgerOn(app: App): Promise<void> {
  await app.setSetting('Parent Ledger Required = Yes');
  halt(app);
}

// ------------------------------------------------------------------------------------------------ Create Ledger form

/** Dashboard -> Ledger Master (Alt+L). */
export async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
}

/**
 * Ledger Master -> Create (F2): the Create Ledger / Create Party form is open, Party Name filled with `name`.
 * Live 28-Dec-2026: while Party Name (mandatory) is empty the form pulls the cursor back into it, so nothing else can
 * be typed; a name is filled first (the visibility cases never save it).
 */
export async function openCreate(app: App, name = 'QA_PLG_Not_Saved'): Promise<void> {
  await ledgerList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.page.locator('#txtlegername').waitFor({ state: 'visible', timeout: 20000 });
  await app.sleep(2.5);
  // live 28-Dec-2026: the form puts the cursor in Party Name a moment after it is drawn (keys typed elsewhere before
  // that land in Party Name)
  for (let i = 0; i < 20 && !(await app.page.evaluate(() => document.activeElement?.id === 'txtlegername')); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  if ((await app.page.locator('#txtlegername').inputValue()) !== name) await app.page.locator('#txtlegername').fill(name);
  halt(app);
}

/**
 * Account Group type-ahead: type `typed`, click the option `label` exactly; the box must then hold `label`.
 * Live 28-Dec-2026: after the pick the app reloads the parent list (Ledger/GetLedgerMaster) and moves the cursor to
 * Station a moment later; keys typed before that land in Station. So the step waits for that answer and the move.
 */
export async function pickGroup(app: App, typed: string, label: string): Promise<void> {
  const page = app.page;
  const box = page.locator('#drpAccountGroup').first();
  await typeInto(app, '#drpAccountGroup', typed, 'Account Group');
  // live 28-Dec-2026: one pick sends Ledger/GetLedgerMaster twice; the second answer resets the Parent Ledger box and
  // the cursor moves to Station. Wait until no such answer came for 2 s (at most 15 s).
  let last = 0;
  let seen = 0;
  const onResp = (r: import('@playwright/test').Response) => {
    if (/\/Ledger\/GetLedgerMaster/i.test(r.url())) { last = Date.now(); seen++; }
  };
  page.on('response', onResp);
  await app.click(OPTION(label), { note: `Account Group: ${label}` });
  const t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    await page.waitForTimeout(250);
    if (seen > 0 && Date.now() - last > 2000) break;
    if (seen === 0 && Date.now() - t0 > 6000) break;
  }
  page.off('response', onResp);
  halt(app);
  expect((await box.inputValue()).trim(), `Account Group is ${label}`).toBe(label);
  await closeLists(app);
  // live 28-Dec-2026: an empty Station (mandatory for party groups) pulls the cursor back like Party Name does, so no
  // other box could be typed in: Station = Others (the visibility cases never save)
  await fillStation(app);
}

/** Station = Others when the box is shown and empty. */
async function fillStation(app: App): Promise<void> {
  const page = app.page;
  if (!(await page.locator('#ddlstation:visible').count())) return;
  if ((await page.locator('#ddlstation').inputValue().catch(() => '')).trim() === 'Others') return;
  const box = page.locator('#ddlstation').first();
  for (let t = 0; t < 3; t++) {
    await app.click('#ddlstation', { note: 'Station' });
    await page.waitForTimeout(400);
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
    await box.pressSequentially('Oth', { delay: 80 });
    await page.waitForTimeout(1500);
    const opt = page.locator(OPTION('Others')).first();
    if (await opt.isVisible().catch(() => false)) {
      await opt.click();
      await page.waitForTimeout(800);
      if ((await box.inputValue()).trim() === 'Others') return;
    }
  }
  expect((await box.inputValue()).trim(), 'Station is Others').toBe('Others');
}

/** Close an open type-ahead list (Station opens by itself after a group pick) without Esc, which would close the form. */
async function closeLists(app: App): Promise<void> {
  if (await app.page.locator('ngb-typeahead-window:visible').count()) {
    await app.page.locator('xpath=//legend[normalize-space()="General Info"] | //*[normalize-space(text())="General Info"]').first()
      .click({ timeout: 3000 }).catch(() => undefined);
    await app.page.waitForTimeout(500);
  }
}

/** Type `text` into the type-ahead `sel` (the cursor must really be in it: checked, typed again when it is not). */
async function typeInto(app: App, sel: string, text: string, note: string): Promise<void> {
  const page = app.page;
  const box = page.locator(sel).first();
  const id = sel.replace(/^#/, '');
  const tries: string[] = [];
  for (let t = 0; t < 5; t++) {
    await app.click(sel, { note });
    await page.waitForTimeout(500);
    if (!(await page.evaluate((i) => document.activeElement?.id === i, id))) await box.focus().catch(() => undefined);
    const where = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '');
    if (where === id) {
      await page.keyboard.press('Control+a');
      await page.keyboard.press('Backspace');
      await box.pressSequentially(text, { delay: 60 });
      await page.waitForTimeout(1500);
      const v = await box.inputValue().catch(() => '');
      // the type-ahead may complete the typed text with its first match (hint): 'Sundry Deb' -> 'Sundry Debtors'
      if (v.toLowerCase().startsWith(text.toLowerCase())) return;
      tries.push(`typed, box '${v}', cursor in '${await page.evaluate(() => document.activeElement?.id || '')}'`);
    } else {
      tries.push(`cursor in '${where}'`);
      await page.waitForTimeout(1000);
    }
  }
  await app.screenshot(`typeInto_${id}_failed`);
  throw new Error(`${note}: could not type '${text}' into ${sel} (${tries.join('; ')})`);
}

export type ParentState = { shown: boolean; enabled: boolean; value: string };

/** Is the Parent Ledger box on the screen, and can it be used? */
export async function parentState(app: App): Promise<ParentState> {
  const lab = app.page.locator(`${PARENT_LABEL} >> visible=true`);
  const box = app.page.locator(`${PARENT} >> visible=true`).first();
  const shown = (await lab.count()) > 0 && (await box.count()) > 0;
  if (!shown) return { shown: false, enabled: false, value: '' };
  const enabled = await box.evaluate((e) => {
    const i = e as HTMLInputElement;
    return !i.disabled && !i.readOnly && !i.closest('fieldset[disabled]') && getComputedStyle(i).pointerEvents !== 'none';
  }).catch(() => false);
  return { shown, enabled, value: (await box.inputValue().catch(() => '')).trim() };
}

/** Parent Ledger must be visible and enabled (sheet: Debtors / Creditors and their subgroups). */
export async function expectShownEnabled(app: App, why: string, opts: { soft?: boolean } = {}): Promise<ParentState> {
  const s = await parentState(app);
  await app.note(`Parent Ledger (${why}): ${s.shown ? 'visible' : 'NOT visible'}${s.shown ? (s.enabled ? ', enabled' : ', DISABLED') : ''}`);
  const ex = opts.soft ? expect.soft : expect;
  ex(s.shown, `${why}: Parent Ledger is visible`).toBe(true);
  ex(s.enabled, `${why}: Parent Ledger is enabled`).toBe(true);
  return s;
}

/** Parent Ledger must be hidden or disabled (sheet: any other group). */
export async function expectHiddenOrDisabled(app: App, why: string, opts: { soft?: boolean } = {}): Promise<ParentState> {
  const s = await parentState(app);
  await app.note(`Parent Ledger (${why}): ${s.shown ? 'visible' : 'hidden'}${s.shown ? (s.enabled ? ', enabled' : ', disabled') : ''}`);
  if (s.shown && s.enabled) await app.screenshot(`parent_ledger_shown_${why.replace(/\W+/g, '_').slice(0, 40)}`);
  (opts.soft ? expect.soft : expect)(s.shown && s.enabled, `${why}: Parent Ledger is hidden or disabled (seen: ${s.shown ? 'visible and enabled' : '-'})`).toBe(false);
  return s;
}

/** The names the Parent Ledger list offers for the typed text (the box is emptied again afterwards). */
export async function parentOptions(app: App, typed: string): Promise<string[]> {
  await typeInto(app, PARENT, typed, 'Parent Ledger');
  const got = (await app.page.locator(OPTIONS).allInnerTexts().catch(() => [] as string[])).map((s) => s.trim()).filter(Boolean);
  await app.page.locator(PARENT).first().fill('');
  await blur(app);
  await closeLists(app);
  await app.note(`Parent Ledger list for '${typed}': ${got.slice(0, 15).join(', ') || '(empty)'}${got.length > 15 ? ` ... (${got.length})` : ''}`);
  return got;
}

/** Choose `name` as the Parent Ledger; the box must then hold it. */
export async function chooseParent(app: App, name: string): Promise<void> {
  await typeInto(app, PARENT, name.slice(0, 12), 'Parent Ledger');
  await app.click(OPTION(name), { note: `Parent Ledger: ${name}` });
  await app.page.waitForTimeout(1000);
  halt(app);
  expect((await app.page.locator(PARENT).first().inputValue()).trim(), `Parent Ledger is ${name}`).toBe(name);
}

/** Leave the form without saving (Esc, "Are you sure you want to close?" Yes) and go to the dashboard. */
export async function leave(app: App): Promise<void> {
  await os.home(app);
}

/** Station (when shown) and Mobile (when shown) so a ledger can be saved. */
export async function fillMandatory(app: App): Promise<void> {
  const page = app.page;
  await fillStation(app);
  if (await page.locator('#txtMobile:visible').count()) {
    const now = (await page.locator('#txtMobile').inputValue().catch(() => '')).replace(/\D/g, '');
    if (now.length !== 10) {
      const v = mobile();
      await app.fill('#txtMobile', v, { note: `Mobile No. 1 (a test number) ${v}` });
      if ((await page.locator('#txtMobile').inputValue()).replace(/\D/g, '') !== v) {
        await page.locator('#txtMobile').fill(v);
      }
    }
  }
  halt(app);
}

/** F10 on the open form; returns every toast seen within ~10 s ('Record Saved Successfully' is waited for). */
export async function save(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { target: '#txtlegername', note: 'F10 Save' });
  for (let i = 0; i < 40 && !/Saved Successfully|Updated Successfully/i.test(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  const said = await toasts();
  await app.note(`Toasts after F10: ${said || '(none)'}`);
  return said;
}

// ------------------------------------------------------------------------------------------------ Ledger Master list

const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;

/** Ledger Master: search `name`; is its row listed? */
export async function ledgerListed(app: App, name: string): Promise<boolean> {
  await ledgerList(app);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  return app.page.locator(`xpath=${ROW(name)}`).first().waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false);
}

/** The Account Group shown in the ledger's list row (col-id with 'Group' in it), '' when there is none. */
export async function listedGroup(app: App, name: string): Promise<string> {
  const cells = app.page.locator(`xpath=${ROW(name)}//div[contains(@col-id,"Group") or contains(@col-id,"group")]`);
  return ((await cells.first().innerText().catch(() => '')) || '').trim();
}

/**
 * Open the saved ledger with its row's Edit button; returns the ledger as the app loaded it (the JSON answer that
 * holds 'parentledgerlinkid', so the stored parent can be read even when the form does not show it).
 */
export async function openModify(app: App, name: string): Promise<{ parentLinkId: string | null; raw: string }> {
  if (!(await ledgerListed(app, name))) throw new Error(`${name} is not in Ledger Master`);
  const page = app.page;
  let raw = '';
  const onResp = async (r: import('@playwright/test').Response) => {
    if (raw) return;
    const t = await r.text().catch(() => '');
    if (/parentledgerlinkid/i.test(t) && t.includes(name) && storedParent(t, name) !== null) raw = t;
  };
  page.on('response', onResp);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify', { note: 'Modify form open' });
  for (let i = 0; i < 20 && !raw; i++) await page.waitForTimeout(250);
  await app.sleep(2);
  page.off('response', onResp);
  halt(app);
  await app.assertValue('#txtlegername', name, { note: `The form holds ${name}` });
  const parentLinkId = storedParent(raw, name);
  await app.note(`Stored parentledgerlinkid of ${name} (from the app's own load): ${parentLinkId ?? '(not in the answer)'}`);
  return { parentLinkId, raw };
}

/**
 * parentledgerlinkid of the ledger named `name` in a JSON answer: the object that holds both a value equal to `name`
 * and a parentledgerlinkid key (an answer can list many ledgers). null when there is no such object.
 */
export function storedParent(raw: string, name: string): string | null {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  let found: string | null = null;
  const walk = (v: unknown): void => {
    if (found !== null || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(walk); return; }
    const o = v as Record<string, unknown>;
    const key = Object.keys(o).find((k) => k.toLowerCase() === 'parentledgerlinkid');
    if (key && Object.values(o).some((x) => typeof x === 'string' && x.trim() === name)) { found = String(o[key]); return; }
    Object.values(o).forEach(walk);
  };
  walk(data);
  return found;
}

/** Clean-up: delete the ledger `name` when it is listed (row Delete, Yes). */
export async function deleteLedger(app: App, name: string): Promise<void> {
  if (!(await ledgerListed(app, name))) return;
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click(YES, { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

// ------------------------------------------------------------------------------------------------ test data

const GROUP_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="name"][normalize-space()="${n}"]]`;

/** Master > Accounts Master > Group ('Account Group List'), from the side menu (as TC_CMAS_001). */
async function groupList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Group', { insideModal: true, note: 'Menu search: Group' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Group"]', { insideModal: true, note: 'Master > Accounts Master > Group' });
  await app.waitText('Account Group List');
  await app.sleep(2);
}

/** TEST DATA: account group `name` under `under` (created only when it is not in the Account Group List). */
export async function ensureGroup(app: App, name: string, under: string): Promise<'there' | 'created'> {
  await groupList(app);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  if (await app.page.locator(`xpath=${GROUP_ROW(name)}`).first().waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false)) {
    await app.note(`TEST DATA: group ${name} is there`);
    return 'there';
  }
  await app.note(`TEST DATA: group ${name} is missing: creating it under ${under}`);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Account Group');
  await app.sleep(1.5);
  await app.fill('#txtGroupName', name, { insideModal: true, note: `Group Name ${name}` });
  await typeInto(app, '#drpAccountGroup', under.slice(0, 9), 'Under Group');
  await app.click(OPTION(under), { note: `Under Group ${under}` });
  await app.sleep(1);
  const toasts = os.watchToasts(app);
  await app.click('#btn-Save', { insideModal: true, note: 'Save' });
  for (let i = 0; i < 40 && !/Saved Successfully|Already Exists/i.test(await toasts()); i++) await app.page.waitForTimeout(250);
  halt(app);
  const said = await toasts();
  // live 28-Dec-2026: a subgroup is not always found by the tree list's search; the app then says it exists
  if (/Already Exists/i.test(said)) {
    await app.note(`TEST DATA: group ${name} is there (the app: '${said}')`);
    await os.home(app);
    return 'there';
  }
  expect(said, `TEST DATA: group ${name} saved`).toMatch(/Record Saved Successfully/i);
  await os.home(app);
  return 'created';
}

/** TEST DATA: ledger `name` in group `group` (created only when it is not in Ledger Master; no parent). */
export async function ensureLedger(app: App, name: string, typed: string, group: string): Promise<'there' | 'created'> {
  if (await ledgerListed(app, name)) {
    await app.note(`TEST DATA: ledger ${name} is there`);
    await os.home(app);
    return 'there';
  }
  await app.note(`TEST DATA: ledger ${name} is missing: creating it in ${group}`);
  await openCreate(app, name);
  await pickGroup(app, typed, group);
  await fillMandatory(app);
  const said = await save(app);
  expect(said, `TEST DATA: ledger ${name} saved`).toMatch(/Record Saved Successfully/i);
  await os.home(app);
  return 'created';
}

/** Data of the Debtor / Creditor cases: the two subgroups and the parent ledgers. */
export async function ensureSheetData(app: App, which: { debtorSub?: boolean; creditorSub?: boolean; debtorSub2?: boolean; creditorSub2?: boolean; parentDebtor?: boolean; parentCreditor?: boolean }): Promise<void> {
  if (which.debtorSub) await ensureGroup(app, DEBTOR_SUB, 'Sundry Debtors');
  if (which.debtorSub2) await ensureGroup(app, DEBTOR_SUB2, 'Sundry Debtors');
  if (which.creditorSub) await ensureGroup(app, CREDITOR_SUB, 'Sundry Creditors');
  if (which.creditorSub2) await ensureGroup(app, CREDITOR_SUB2, 'Sundry Creditors');
  if (which.parentDebtor) await ensureLedger(app, PARENT_DEBTOR, 'Sundry Deb', 'Sundry Debtors');
  if (which.parentCreditor) await ensureLedger(app, PARENT_CREDITOR, 'Sundry Cr', 'Sundry Creditors');
  halt(app);
}
