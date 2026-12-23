// TC_MSTR_071: Create a ledger with full details: address, country, state, city, pincode, GSTIN, opening balance with Dr/Cr, credit days, mobile, WhatsApp   (P2; scenario MS-04)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used fixed names and GSTIN, and did not read the fields
// back on Modify Party, the PAN or the default Dr/Cr side.
// Test data the script makes itself: a NEW customer QA_CustFull_071_<time> (Sundry Debtors) and a NEW supplier
// QA_SuppFull_071_<time> (Sundry Creditors), each with a fresh valid Delhi test GSTIN (state code 07, a PAN made from the
// time, check character computed by lib/testData.gstin) and a fresh mobile (also typed as WhatsApp No.).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "QA Billing General", any QA trade company works).
// Preconditions "Station Required?" = Yes and "Ledger Name Duplicate allowed?" = No: ensureSetting, put back by the fixture.
// Ids from backend/knowledge/e2e_specs/masters.md (#ddlCountryLinkID, #ddlStateLinkID, #ddlCity, #txtPostalCode,
// #txtOpeningBalance, #ddlIsDebitCredit, #txtCreditDays, #txtMobile) and lib/testData.ts (#txtGSTNo, 'Ledger Type').
// QUESTION: Address, PAN and WhatsApp No. have no recorded id; they are found by their label text.
// Destructive: creates two ledgers with an opening balance in the QA company. They are kept: a ledger with an opening
// balance cannot be deleted (warning "Transaction Available", masters.md NEEDS DECISION 3).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { gstin } from '../../lib/testData';

// ---------------------------------------------------------------- local helpers (no lib helper covers these master screens)
// Selectors: backend/knowledge/e2e_specs/ledger-master-crud.md + masters.md (Account Group List, Create / Modify Account
// Group #txtGroupName / #drpAccountGroup (Under Group) / #drpProhibited / #btn-Save / #btn-Update, Ledger Master, Create /
// Modify Party, row buttons "Edit/F3" / "Delete", confirmation "Are you sure you want to delete the selected Record?",
// toasts notifier__notification--{success,warning,error}: seen live 08-Oct-2026). Ledger Master create = the live-passing
// accounting/DATA_ACC_contra_ledgers.spec.ts; ledger Edit = lib/testData.ts openLedgerEdit (live 15-Dec-2026).
const YES = 'ngb-modal-window #btnYes >> visible=true';
const NO = 'ngb-modal-window #btnNo >> visible=true';
const SEARCH = 'input#SearchBox >> visible=true';
const CONFIRM = 'Are you sure you want to delete the selected Record?';

type Toast = { text: string; kind: string };

/** The app's toasts from now on (text + kind: success = green, warning, error); call the result to read them. */
function watchKinds(app: App): () => Promise<Toast[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __m2T?: { text: string; kind: string }[]; __m2O?: MutationObserver };
    document.querySelectorAll('.notifier__notification').forEach((e) => e.setAttribute('data-m2old', '1'));
    w.__m2T = [];
    w.__m2O?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification:not([data-m2old])').forEach((e) => {
      const text = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String((e as HTMLElement).className)) || [])[1] || '';
      if (text && !w.__m2T!.some((x) => x.text === text)) w.__m2T!.push({ text, kind });
    });
    w.__m2O = new MutationObserver(grab);
    w.__m2O.observe(document.body, { childList: true, subtree: true, characterData: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return ((await page.evaluate(() => (window as unknown as { __m2T?: { text: string; kind: string }[] }).__m2T || []).catch(() => [])) as Toast[]);
  };
}

/** Wait (at most `ms`) until a toast matches `re`; returns every toast seen. */
async function toastLike(app: App, read: () => Promise<Toast[]>, re: RegExp, ms = 12000): Promise<Toast[]> {
  for (let t = 0; t < ms; t += 250) {
    if ((await read()).some((x) => re.test(x.text))) break;
    await app.page.waitForTimeout(250);
  }
  return read();
}

const said = (ts: Toast[]) => ts.map((x) => `${x.kind || '?'}: ${x.text}`).join(' | ') || '(no toast)';

/** The sheet's toast: its words (`re`) and its colour (`kind`: success = green, warning, error). */
function expectToast(ts: Toast[], re: RegExp, kind: string, what: string): void {
  const t = ts.find((x) => re.test(x.text));
  expect(t, `${what} (toasts seen: ${said(ts)})`).toBeTruthy();
  expect(t!.kind, `${what}: a ${kind} toast`).toBe(kind);
}

/** Value of a box as stored (a select: its shown option); `raw` keeps the spaces. */
async function val(app: App, sel: string, raw = false): Promise<string> {
  const v = await app.page.locator(sel).first().evaluate((e) => (e.tagName === 'SELECT'
    ? ((e as HTMLSelectElement).selectedOptions[0]?.text || '')
    : String((e as HTMLInputElement).value ?? ''))).catch(() => '');
  return raw ? String(v) : String(v).replace(/\s+/g, ' ').trim();
}

/** A 10-digit mobile number no other run uses. */
const mobileNo = () => `9${String(Date.now()).slice(-9)}`;

/** A typeahead box (Under Group, Account Group): type `typed`, take `label` from its list (DATA_ACC_contra_ledgers). */
async function typeahead(app: App, sel: string, typed: string, label: string): Promise<void> {
  await app.click(sel, { note: `${sel}: open` });
  await app.press('Control+a', { target: sel });
  await app.fill(sel, typed, { note: `${sel}: type ${typed}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${label}"]`, { note: `pick ${label}` });
  await app.sleep(1.5);
  await app.assertValue(sel, label, { note: `${sel} = ${label}` });
}

type GRow = { idx: number; texts: string[] };

/** Rows drawn in the list's grid (not in a popup): row-index and every text in the row. */
async function gridRows(app: App): Promise<GRow[]> {
  const raw = (await app.page.evaluate(() => {
    const by: Record<string, string[]> = {};
    document.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('ngb-modal-window') || !(r as HTMLElement).getClientRects().length) return;
      const k = r.getAttribute('row-index') || '';
      const list = by[k] || (by[k] = []);
      r.querySelectorAll('*').forEach((e) => {
        const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join(' ').replace(/\s+/g, ' ').trim();
        if (own && !list.includes(own)) list.push(own);
      });
    });
    return by;
  }).catch(() => ({}))) as Record<string, string[]>;
  return Object.entries(raw).map(([k, texts]) => ({ idx: Number(k), texts }))
    .filter((r) => !Number.isNaN(r.idx)).sort((a, b) => a.idx - b.idx);
}

/** Every row of the list (the grid is scrolled top to bottom to draw them all). */
async function allRows(app: App): Promise<GRow[]> {
  const seen = new Map<number, string[]>();
  const add = async () => { for (const r of await gridRows(app)) if (!seen.has(r.idx)) seen.set(r.idx, r.texts); };
  await add();
  const h = await app.page.evaluate(() => (document.querySelector('.ag-body-viewport') as HTMLElement | null)?.scrollHeight || 0).catch(() => 0);
  for (let y = 300; y <= h + 300; y += 300) {
    await app.page.evaluate((top) => { const v = document.querySelector('.ag-body-viewport') as HTMLElement | null; if (v) v.scrollTop = top; }, y).catch(() => undefined);
    await app.page.waitForTimeout(200);
    await add();
  }
  await app.page.evaluate(() => { const v = document.querySelector('.ag-body-viewport') as HTMLElement | null; if (v) v.scrollTop = 0; }).catch(() => undefined);
  return [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([idx, texts]) => ({ idx, texts }));
}

/** Rows that show exactly `name` (as a whole text, not inside a longer name). */
const named = (rows: GRow[], name: string) => rows.filter((r) => r.texts.includes(name));

const BTN_EDIT = '[starts-with(@id,"Grideditbtn") or contains(@title,"Edit") or .//*[local-name()="title"][contains(.,"Edit")]]';
const BTN_DEL = '[starts-with(@id,"Griddelete") or contains(@title,"Delete") or .//*[local-name()="title"][contains(.,"Delete")]]';
/** The Edit/F3 or Delete button of the list row with row-index `idx`. */
const rowBtn = (idx: number, which: string) =>
  `xpath=(//div[@role="row"][@row-index="${idx}"][not(ancestor::ngb-modal-window)]//*[self::button or self::a]${which})[1]`;

// ------------------------------------------------ Account Group
/** Master > Accounts Master > Group: the 'Account Group List' with its group tree. */
async function groupList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('group', { note: 'Master > Accounts Master > Group' });
  await app.waitText('Account Group List');
  await app.sleep(2);
}

/** F2 on the list: the 'Create Account Group' form. */
async function groupForm(app: App): Promise<void> {
  await app.press('F2', { note: 'F2 (Create/F2)' });
  await app.waitText('Create Account Group');
  await app.sleep(1.5);
}

/** Search box of the list. */
async function search(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** row-index of the first list row that shows `name` (-1: none). */
async function rowOf(app: App, name: string): Promise<number> {
  const r = named(await gridRows(app), name)[0];
  return r ? r.idx : -1;
}

/** Save (F10) / Update on the open form; returns the toasts (waits for one matching `re`, at most 12 s). */
async function submit(app: App, re: RegExp, button = '#btn-Save'): Promise<Toast[]> {
  const read = watchKinds(app);
  await app.click(button, { note: button === '#btn-Save' ? 'Save (F10)' : 'Update' });
  return toastLike(app, read, re);
}

/** Leave an open Create / Modify Account Group form without saving; back on the list. */
async function closeGroupForm(app: App): Promise<void> {
  if ((await os.seen(app, 'Create Account Group')) || (await os.seen(app, 'Modify Account Group'))) {
    await app.press('Escape', { note: 'Esc: close the form' });
    await app.sleep(1.5);
    await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes' });
    await app.sleep(1.5);
  }
  if (!(await os.seen(app, 'Account Group List'))) await groupList(app);
}

/** A NEW group `name` under `under` (picked by typing `typed`), Prohibited left No, saved: the case's precondition. */
async function createGroup(app: App, name: string, under = 'Indirect Expenses', typed = 'Indir'): Promise<void> {
  await groupList(app);
  await groupForm(app);
  await app.fill('#txtGroupName', name, { note: `Group Name ${name}` });
  await typeahead(app, '#drpAccountGroup', typed, under);
  await app.click('#btn-Save', { note: 'Save (F10)' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(1.5);
  await closeGroupForm(app);
}

/** List search + Edit/F3 on the row of `name`: the 'Modify Account Group' form. */
async function openGroup(app: App, name: string): Promise<void> {
  await groupList(app);
  await search(app, name);
  const idx = await rowOf(app, name);
  expect(idx, `${name} is listed in the Account Group List`).toBeGreaterThanOrEqual(0);
  await app.click(rowBtn(idx, BTN_EDIT), { note: `Edit/F3 on ${name}` });
  await app.waitText('Modify Account Group');
  await app.sleep(1.5);
}

/** Delete on the list row of `name`. `answer` Yes: the confirmation is answered Yes; 'No': answered No (never delete). */
async function deleteRow(app: App, name: string, answer: 'Yes' | 'No'): Promise<{ asked: boolean; toasts: Toast[] }> {
  const idx = await rowOf(app, name);
  expect(idx, `${name} is listed`).toBeGreaterThanOrEqual(0);
  const read = watchKinds(app);
  await app.click(rowBtn(idx, BTN_DEL), { note: `Delete on ${name}` });
  let asked = false;
  for (let t = 0; t < 8000; t += 250) {
    asked = await os.seen(app, CONFIRM);
    if (asked || (await read()).length) break;
    await app.page.waitForTimeout(250);
  }
  if (asked) {
    await app.click(answer === 'Yes' ? YES : NO, { insideModal: true, note: `Confirmation: ${answer}` });
    if (answer === 'Yes') await toastLike(app, read, /\S/);
    await app.sleep(1.5);
  }
  return { asked, toasts: await read() };
}

/** Clean-up: delete the group `name` when it is still listed (nothing is asserted). */
async function removeGroup(app: App, name: string): Promise<void> {
  await groupList(app);
  await search(app, name);
  const idx = await rowOf(app, name);
  if (idx < 0) { await app.note(`clean-up: group ${name} is not listed`); return; }
  await app.click(rowBtn(idx, BTN_DEL), { note: `clean-up: Delete group ${name}` });
  await app.waitText(CONFIRM);
  await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(1.5);
}

// ------------------------------------------------ Ledger Master
const LROW = (name: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;

/** Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
}

/** Station Others in the open party form (DATA_ACC_contra_ledgers, live). */
async function stationOthers(app: App): Promise<void> {
  await app.click('#ddlstation', { note: 'Station' });
  await app.press('O');
  await app.press('t');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  await app.sleep(1);
}

/** Ledger Master > Create/F2: a NEW ledger `name` in `group` (Station Others / mobile when the form asks), F10. */
async function newLedger(app: App, name: string, o: { group?: string; typed?: string; mobile?: string } = {}): Promise<Toast[]> {
  await ledgerList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  if (o.group) await typeahead(app, '#drpAccountGroup', o.typed ?? o.group, o.group);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) await stationOthers(app);
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', o.mobile ?? mobileNo(), { note: 'Mobile' });
  const read = watchKinds(app);
  await app.press('F10', { note: 'Save the ledger (F10)' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  const out = await read();
  await leaveLedgerForm(app);
  return out;
}

/** Esc out of an open Create / Modify Party form (Close? Yes). */
async function leaveLedgerForm(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Esc: close the form' });
  await app.sleep(1.5);
  await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes' });
  await app.sleep(1.5);
}

/** Ledger Master: search `name`, Edit/F3 on its row; the ledger is open (Modify Party). */
async function editLedger(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  await app.click(`xpath=${LROW(name)}`, { note: `Ledger ${name}` });
  await app.click(`xpath=${LROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 on ${name}` });
  await app.sleep(3);
  await app.assertValue('#txtlegername', name, { note: `${name} is open` });
}

/** Clean-up: delete the ledger `name` when it is listed (nothing is asserted). */
async function removeLedger(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  if (!(await app.page.locator(`xpath=${LROW(name)}`).count())) { await app.note(`clean-up: ledger ${name} is not listed`); return; }
  await app.click(`xpath=${LROW(name)}`, { note: `Ledger ${name}` });
  await app.click(`xpath=(${LROW(name)}//*[self::button or self::a]${BTN_DEL})[1]`, { note: `clean-up: Delete ledger ${name}` });
  await app.waitText(CONFIRM);
  await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(1.5);
}
// ---------------------------------------------------------------- end of local helpers

const ADDRESS = 'xpath=(//*[starts-with(normalize-space(text()),"Address")]/following::*[self::input or self::textarea][1])[1]';
const PAN = 'xpath=(//*[normalize-space(text())="PAN" or starts-with(normalize-space(text()),"PAN ")]/following::input[1])[1]';
const WHATSAPP = 'xpath=(//*[contains(normalize-space(text()),"WhatsApp")]/following::input[1])[1]';
const LEDGER_TYPE = 'xpath=//*[normalize-space(text())="Ledger Type"]/following::select[1]';

/** A select box: choose `text`; a typed box: type it and take the entry `text` when a suggestion list offers it. */
async function setBox(app: App, sel: string, text: string): Promise<void> {
  const isSelect = await app.page.locator(sel).first().evaluate((e) => e.tagName === 'SELECT').catch(() => false);
  if (isSelect) {
    await app.select(sel, text, { note: `${sel} = ${text}` });
  } else {
    await app.click(sel, { note: sel });
    await app.press('Control+a', { target: sel });
    await app.fill(sel, text, { note: `${sel}: type ${text}` });
    await app.sleep(2);
    const opt = `xpath=//*[self::li or self::button or self::a][normalize-space()="${text}"]`;
    if (await app.page.locator(opt).first().isVisible().catch(() => false)) await app.click(opt, { note: `pick ${text}` });
  }
  await app.sleep(1);
  await app.assertValue(sel, text, { note: `${sel} = ${text}` });
}

/** A plain box: Control+A, then type `v`. */
async function typeIn(app: App, sel: string, v: string): Promise<void> {
  await app.click(sel, { note: sel });
  await app.press('Control+a', { target: sel });
  await app.fill(sel, v, { note: `${sel} = ${v}` });
}

const FIELDS: Record<string, string> = {
  address: ADDRESS, country: '#ddlCountryLinkID', state: '#ddlStateLinkID', city: '#ddlCity', pincode: '#txtPostalCode',
  gstin: '#txtGSTNo', opening: '#txtOpeningBalance', drcr: '#ddlIsDebitCredit', creditDays: '#txtCreditDays',
  mobile: '#txtMobile', whatsapp: WHATSAPP,
};

async function readAll(app: App): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [k, sel] of Object.entries(FIELDS)) out[k] = await val(app, sel);
  return out;
}

/**
 * Steps 3-11 for one party: Create/F2, every field of the sheet, F10, Esc. Returns the default Dr/Cr side (read before
 * it is changed), the values as typed (read from the boxes before the save) and the toasts of the save.
 */
async function fullParty(app: App, name: string, group: 'Sundry Debtors' | 'Sundry Creditors', pan: string):
  Promise<{ defaultSide: string; typed: Record<string, string>; toasts: Toast[]; gst: string }> {
  const mob = mobileNo();
  const gst = gstin('07', pan);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  if (group === 'Sundry Debtors') expect(await val(app, '#drpAccountGroup'), 'Account Group Sundry Debtors').toBe(group);
  else await typeahead(app, '#drpAccountGroup', 'Sundry Cred', group);
  await stationOthers(app);
  await typeIn(app, ADDRESS, '12 Test Street');
  await setBox(app, '#ddlCountryLinkID', 'India');
  await setBox(app, '#ddlStateLinkID', 'Delhi');
  await setBox(app, '#ddlCity', 'Delhi');
  await typeIn(app, '#txtPostalCode', '110001');
  // GSTIN: a registered Ledger Type first when the form has that box (lib/testData.ensureSupplierGstin, live 15-Dec-2026)
  const reg = await app.page.locator(LEDGER_TYPE).first().evaluate((e) =>
    [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /^(regular|registered)/i.test(t)) || '').catch(() => '');
  if (reg) await app.select(LEDGER_TYPE, reg, { note: `Ledger Type = ${reg}` });
  await typeIn(app, '#txtGSTNo', gst);
  await app.press('Tab', { target: '#txtGSTNo' });
  await app.sleep(1.5);
  const defaultSide = await val(app, '#ddlIsDebitCredit');
  await typeIn(app, '#txtOpeningBalance', '1000');
  await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr/Cr = Dr' });
  await typeIn(app, '#txtCreditDays', '30');
  await typeIn(app, '#txtMobile', mob);
  await typeIn(app, WHATSAPP, mob);
  const typed = await readAll(app);
  const read = watchKinds(app);
  await app.press('F10', { note: 'Save (F10)' });
  const toasts = await toastLike(app, read, /Saved Successfully|Invalid|Exists/i);
  await leaveLedgerForm(app);
  return { defaultSide, typed, toasts, gst };
}

/** Step 12: search, Edit/F3, read every field (and the PAN) against what was typed. */
async function checkReopen(app: App, name: string, r: { typed: Record<string, string>; gst: string }): Promise<void> {
  await editLedger(app, name);
  const back = await readAll(app);
  const want: Record<string, string> = {
    address: '12 Test Street', country: 'India', state: 'Delhi', city: r.typed.city, pincode: '110001', gstin: r.gst,
    drcr: 'Dr', creditDays: '30', mobile: r.typed.mobile, whatsapp: r.typed.mobile,
  };
  for (const [k, v] of Object.entries(want)) expect(back[k], `${name}: ${k} is shown again`).toBe(v);
  expect(os.num(back.opening), `${name}: opening balance 1000 is shown again`).toBe(1000);
  expect(await val(app, PAN), `${name}: PAN is filled from GSTIN characters 3-12`).toBe(r.gst.slice(2, 12));
  await leaveLedgerForm(app);
}

test('Create a ledger with full details: address, country, state, city, pincode, GSTIN, opening balance with Dr/Cr, credit days, mobile, WhatsApp',
  { tag: ['@TC_MSTR_071', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_071', createsData: true });
  const cust = os.freshName('QA_CustFull_071');
  const supp = os.freshName('QA_SuppFull_071');
  const n = Number(String(Date.now()).slice(-4));
  const pan = (k: number) => `AAACQ${String((n + k) % 10000).padStart(4, '0')}R`;

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Station Required? = Yes');                 // precondition (QA baseline); put back by the fixture
    await app.ensureSetting('Ledger Name Duplicate allowed? = No');     // precondition (QA baseline); put back by the fixture
  });

  await test.step('2. Open Master > Accounts Master > Ledger', async () => {
    await ledgerList(app);
  });

  let c: { defaultSide: string; typed: Record<string, string>; toasts: Toast[]; gst: string } = { defaultSide: '', typed: {}, toasts: [], gst: '' };
  await test.step('3-11. "Create/F2"; Party Name QA-<run>-CustFull, Sundry Debtors, Station Others; Address 12 Test Street; Country India, State Delhi, City Delhi; Pincode 110001; a valid Delhi GSTIN; Opening Balance 1000 Dr; Credit Days 30, Mobile and WhatsApp No.; F10, then Esc', async () => {
    c = await fullParty(app, cust, 'Sundry Debtors', pan(0));
    expectToast(c.toasts, /Record Saved Successfully/i, 'success', 'Toast "Record Saved Successfully."');
    expect(c.defaultSide, 'customer opening balance side is Dr (the default)').toBe('Dr');
  });

  await test.step('12. Search the ledger, click Edit/F3 and read every field', async () => {
    await checkReopen(app, cust, c);
  });

  await test.step('13. Repeat for QA-<run>-SuppFull with Sundry Creditors and check the default Dr/Cr side before you change it', async () => {
    await ledgerList(app);
    const s = await fullParty(app, supp, 'Sundry Creditors', pan(1));
    expect(s.defaultSide, 'supplier opening balance side is Cr (the default)').toBe('Cr');
    expectToast(s.toasts, /Record Saved Successfully/i, 'success', 'Toast "Record Saved Successfully." (supplier)');
    await checkReopen(app, supp, s);
  });

  await os.home(app);
});
