// TC_CMAS_178: Lower Rate TDS window lists certificate rows   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run):
//  - TDS category QA_TDS_194C_<time> (Section 194C, Payment Code 194, Individual/HUF 30000, 1 % / 20 %) with an Indirect
//    Expenses posting ledger QA_TDSExp_178_<time> (the TC_CMAS_176 steps);
//  - creditor QA_Supplier_178_<time> (the sheet's QA_Supplier_Reg, which must not be changed: a shared ledger) linked to
//    the category in Modify Party (TDS Applicable Yes, TDS Category, PAN).
// Data notes: company QA Chemist (the sheet's). Ledger TDS captions and 'Deduct at Lower Rate' (deductAtLowerRate) from
// backend/knowledge/accounts.yaml; Lower Rate TDS columns from the sheet. Not seen live yet.
// TODO live: how rows are entered in the 'Lower Rate TDS' window (sheet: UNVERIFIED, the popup is not routed); the cells
// are found by their headings. Reopening the window on a saved ledger uses the 'Lower Rate' button/link of the form.
// Settings: Enable TDS = Yes (the fixture puts any change back).
// Destructive: creates two ledgers and a TDS category (kept: this run's own).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';
const YES = 'ngb-modal-window #btnYes >> visible=true';
const FCN = (ctl: string) => `xpath=(//*[@formcontrolname="${ctl}" or @id="${ctl}"][not(self::label)])[1]`;
const byLabel = (label: string, tag = 'select') => `xpath=(//*[normalize-space(text())="${label}"]/following::${tag}[1])[1]`;
const tdsRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;

/** Master > TDS by the side-menu search (masters/TC_GRBI_295, passed): the TDS category list (/mstr/TDS). */
async function tdsList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'TDS', { insideModal: true, note: 'Menu search: TDS' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / TDS"]', { insideModal: true, note: 'Master > TDS' });
  await app.sleep(3);
}

/** Ledger Master (Alt+L) > Create (F2): a ledger `name` in `group`; Station Others (and a mobile) for a party. */
async function newLedger(app: App, name: string, group: string, party = false): Promise<void> {
  await pur.openLedgerList(app, name);
  await app.press('F2', { note: 'Create ledger (F2)' });
  await app.sleep(3);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', group.slice(0, 11), { note: `Account Group ${group}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a or self::span or self::div][normalize-space()="${group}"]`, { note: group });
  await app.assertValue('#drpAccountGroup', group);
  if (party) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(2);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
    await app.fill('#txtMobile', '{{mobile}}', { optional: true, note: 'Mobile No. 1' });
  }
  await app.press('F10', { target: '#txtlegername', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Ledger Master (Alt+L) > the ledger > Edit: 'Modify Party' is open (as accounting/TC_CACC_226, lib/testData). */
async function openLedgerEdit(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
  await app.click(row, { note: `Ledger ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
}

/** col-id of the column whose heading matches `head` (inside the last open window when `inModal`). */
async function colOf(app: App, head: RegExp, inModal = false): Promise<string> {
  const heads = await app.page.evaluate((m) => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => (m ? !!h.closest('ngb-modal-window') : true) && (h as HTMLElement).getClientRects().length)
    .map((h) => [h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()]), inModal).catch(() => [] as string[][]);
  return (heads.find(([, t]) => head.test(t)) || [''])[0];
}

/** Type `value` in the grid cell of the column headed `head`, row `row` (select by visible text when the cell is a select). */
async function gridSet(app: App, head: RegExp, value: string, opts: { row?: number; inModal?: boolean; option?: RegExp } = {}): Promise<void> {
  const row = opts.row ?? 0;
  const col = await colOf(app, head, opts.inModal);
  if (!app.failed) expect(col, `the grid has a column ${head}`).toBeTruthy();
  const scope = opts.inModal ? '(//ngb-modal-window)[last()]' : '';
  const cell = `xpath=(${scope}//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;
  await app.click(cell, { note: `Cell ${head}` });
  await app.sleep(1);
  const sel = `xpath=(${scope}//div[@row-index="${row}"]//div[@col-id="${col}"]//select)[1]`;
  if (await app.page.locator(sel).count()) {
    const want = opts.option
      ? await app.page.locator(sel).first().evaluate((e, re) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())
        .find((t) => new RegExp(re, 'i').test(t)) || '', opts.option.source).catch(() => '')
      : value;
    await app.select(sel, want, { note: `${head} = ${want}` });
  } else {
    const inp = `xpath=(${scope}//div[@row-index="${row}"]//div[@col-id="${col}"]//input)[1]`;
    if (await app.page.locator(inp).first().isVisible().catch(() => false)) {
      await app.press('Control+a', { target: inp });
      await app.fill(inp, value, { note: `${head} = ${value}` });
    } else {
      for (const ch of value) await app.press(ch, { note: `${head} = ${value}` });
    }
  }
  await app.press('Enter');
  await app.sleep(1);
}

/** Cells (heading -> text) of grid row `row`. */
async function gridRow(app: App, row = 0, inModal = false): Promise<Record<string, string>> {
  return app.page.evaluate(([r, m]) => {
    const root = m ? [...document.querySelectorAll('ngb-modal-window')].pop() : document;
    if (!root) return {};
    const out: Record<string, string> = {};
    root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      const id = h.getAttribute('col-id');
      const head = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const c = root.querySelector(`[row-index="${r}"] [col-id="${id}"]`) as HTMLElement | null;
      if (c && head) out[head] = ((c.querySelector('input') as HTMLInputElement | null)?.value || c.innerText || '').trim();
    });
    return out;
  }, [row, inModal] as [number, boolean]).catch(() => ({} as Record<string, string>));
}

const saidSince = async (app: App, t0: number) => (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');

/** Master > TDS > Create: name, section, payment code, posting ledger, rate row; F10. Returns the app's message. */
async function createTdsCategory(app: App, c: { name: string; section: string; payment: string; ledger: string }): Promise<string> {
  await tdsList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.fill(FCN('tDSCategoryName'), c.name, { note: `TDS Category Name ${c.name}` });
  await app.fill(FCN('sectionCode'), c.section, { note: `Section Code ${c.section}` });
  await app.fill(FCN('paymentCode'), c.payment, { note: `Payment Code ${c.payment}` });
  await app.click(FCN('LedgerName'), { note: 'TDS Posting Ledger' });
  await app.fill(FCN('LedgerName'), c.ledger, { note: `Search ${c.ledger}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//*[self::li or self::div or self::span or self::td or self::mat-option][normalize-space()="${c.ledger}"][not(self::input)])[last()]`, { note: `Ledger ${c.ledger}` });
  await app.sleep(1.5);
  await gridSet(app, /payee\s*category/i, 'Individual/HUF', { option: /individual/i });
  await gridSet(app, /threshold/i, '30000');
  await gridSet(app, /with\s*pan/i, '1');
  await gridSet(app, /without\s*pan/i, '20');
  const t0 = await pageNow(app.page);
  await app.press('F10', { note: 'Save (F10)' });
  await app.sleep(3);
  return saidSince(app, t0);
}

/** Modify Party: TDS Applicable = Yes, TDS Category = `cat`, PAN; F10 (captions from backend/knowledge/accounts.yaml). */
async function linkTds(app: App, party: string, cat: string, pan: string): Promise<void> {
  await openLedgerEdit(app, party);
  await app.select(byLabel('TDS Applicable'), 'Yes', { note: 'TDS Applicable = Yes' });
  await app.sleep(1.5);
  await app.select(byLabel('TDS Category'), cat, { note: `TDS Category = ${cat}` });
  await app.fill('#txtPANNo', pan, { note: `PAN ${pan}` });
  await app.press('F10', { note: 'F10 Update the party' });
  await app.sleep(3);
  await app.click(YES, { optional: true, insideModal: true });
  await os.home(app);
}

const pad2 = (n: number) => String(n).padStart(2, '0');
const dmy = (d: Date) => `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
const COLUMNS = ['S.No.', 'TDS Category', 'Sec. Code', 'Certificate No.', 'Valid From', 'Valid Till', 'Amount', 'Rate %', 'Action'];
const LOWER_BOX = 'xpath=(//*[@id="deductAtLowerRate" or @formcontrolname="deductAtLowerRate"] | //*[contains(translate(normalize-space(text()),"LOWER","lower"),"deduct at lower rate")]/following::*[self::select or self::input][1])[1]';
const LOWER_OPEN = 'xpath=(//*[self::button or self::a or self::span or self::i][contains(translate(normalize-space(.),"LOWER RATE","lower rate"),"lower rate") or contains(translate(@title,"LOWER RATE","lower rate"),"lower rate")][not(ancestor::ngb-modal-window)])[1]';

/** Headings of the open Lower Rate TDS window (grid or table). */
async function windowHeads(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].pop();
    if (!m) return [];
    return [...m.querySelectorAll('.ag-header-cell, th')].map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  }).catch(() => [] as string[]);
}

async function windowRows(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].pop();
    if (!m) return [];
    return [...m.querySelectorAll('[role=row][row-index], tbody tr')].map((r) => {
      const vals = [...r.querySelectorAll('input')].map((i) => (i as HTMLInputElement).value);
      return `${((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()} ${vals.join(' ')}`.trim();
    });
  }).catch(() => [] as string[]);
}

test("Lower Rate TDS window lists certificate rows → Modify QA_Supplier_Reg → Deduct at lower rate = Yes → 'Lower Rate TDS' window with its columns → row QA_TDS_194C, QA123, today, +1 year, 100000, 0.5 → F10 → reopened: the row is listed",
  { tag: ['@TC_CMAS_178', '@p3', '@masters', '@tds'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_178', createsData: true });
  const cat = os.freshName('QA_TDS_194C');
  const expense = os.freshName('QA_TDSExp_178');
  const party = os.freshName('QA_Supplier_178');
  const pan = `AAAPQ${String(Date.now()).slice(-4)}L`;
  const from = new Date();
  const till = new Date(from); till.setFullYear(till.getFullYear() + 1);

  try {
    await test.step("Precondition: Enable TDS = Yes; TDS category QA_TDS_194C exists; party ledger QA_Supplier_Reg linked to it", async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Enable TDS = Yes');
      await newLedger(app, expense, 'Indirect Expenses');
      const said = await createTdsCategory(app, { name: cat, section: '194C', payment: '194', ledger: expense });
      if (!app.failed) expect(said, `the TDS category ${cat} is saved`).toMatch(/sav|success/i);
      await newLedger(app, party, 'Sundry Creditors', true);
      await linkTds(app, party, cat, pan);
    });

    await test.step('1. Open Master > Ledger and modify QA_Supplier_Reg', async () => {
      await openLedgerEdit(app, party);
    });

    await test.step("2. In the TDS section set 'Deduct at lower rate' = Yes", async () => {
      const tag = await app.page.locator(LOWER_BOX).first().evaluate((e) => e.tagName.toLowerCase()).catch(() => '');
      if (tag === 'select') await app.select(LOWER_BOX, 'Yes', { note: 'Deduct at lower rate = Yes' });
      else await app.click(LOWER_BOX, { note: 'Deduct at lower rate: tick (Yes)' });
      await app.waitText('Lower Rate TDS', { note: "the window titled 'Lower Rate TDS' opens" });
      await app.sleep(2);
      const heads = await windowHeads(app);
      await app.note(`Lower Rate TDS columns: ${heads.join(' | ')}`);
      if (!app.failed) for (const c of COLUMNS) expect(heads, `column '${c}'`).toContain(c);
    });

    await test.step("3. In the 'Lower Rate TDS' window add a row: TDS Category QA_TDS_194C, Certificate No. QA123, Valid From today, Valid Till +1 year, Amount 100000, Rate % 0.5", async () => {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Add")]', { insideModal: true, optional: true, note: 'Add row (when the window has an Add button)' });
      await gridSet(app, /^TDS Category/i, cat, { inModal: true, option: new RegExp(cat) });
      await gridSet(app, /^Certificate No/i, 'QA123', { inModal: true });
      await gridSet(app, /^Valid From/i, dmy(from), { inModal: true });
      await gridSet(app, /^Valid Till/i, dmy(till), { inModal: true });
      await gridSet(app, /^Amount/i, '100000', { inModal: true });
      await gridSet(app, /^Rate/i, '0.5', { inModal: true });
      const rows = await windowRows(app);
      await app.note(`Rows in the window: ${JSON.stringify(rows)}`);
      if (!app.failed) expect(rows.some((r) => r.includes('QA123')), 'the certificate row QA123 is in the window').toBe(true);
    });

    await test.step('4. Close the window (x) and press F10 to save the ledger', async () => {
      await app.click('xpath=((//ngb-modal-window)[last()]//button[contains(@class,"close") or @aria-label="Close" or normalize-space()="×" or normalize-space()="x"])[1]', { insideModal: true, note: 'Close (x)' });
      await app.sleep(1.5);
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'F10 save the ledger' });
      await app.sleep(3);
      await app.click(YES, { optional: true, insideModal: true });
      const said = await saidSince(app, t0);
      await app.note(`The app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, 'the ledger is saved').toMatch(/updated|saved|success/i);
      await os.home(app);
    });

    await test.step('5. Reopen the ledger and open Lower Rate TDS again', async () => {
      await openLedgerEdit(app, party);
      await app.click(LOWER_OPEN, { note: 'Open Lower Rate TDS' });
      await app.waitText('Lower Rate TDS');
      await app.sleep(2);
      const rows = await windowRows(app);
      await app.note(`Rows after reopening: ${JSON.stringify(rows)}`);
      if (!app.failed) {
        const row = rows.find((r) => r.includes('QA123'));
        expect(row, 'the saved certificate row is listed after reopening').toBeTruthy();
        expect(row, 'with TDS Category QA_TDS_194C').toContain(cat);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
