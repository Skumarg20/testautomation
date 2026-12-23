// TC_CMAS_176: Create a TDS category with section, rate and threshold   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run):
//  - TDS category QA_TDS_194C_<time> (the sheet's QA_TDS_194C), Section 194C, Payment Code 194, rate row Individual/HUF,
//    threshold 30000, with PAN 1 %, without PAN 20 %;
//  - an Indirect Expenses ledger QA_TDSExp_176_<time> as the TDS Posting Ledger (the sheet: 'the Indirect Expense ledger');
//  - a creditor QA_TDSParty_176_<time> linked to the category in Modify Party (TDS Applicable Yes, TDS Category, PAN),
//    the sheet's 'party linked to QA_TDS_194C' for step 9; the Payment voucher of step 9 is left unsaved.
// Data notes: company QA Chemist (the sheet's). Field ids from backend/knowledge/accounts.yaml 'TDS Category Master'
// (tDSCategoryName, sectionCode, paymentCode, LedgerName, effectiveDate) and 'Ledger Create / Modify' (TDS Applicable,
// TDS Category, PAN txtPANNo); Payment voucher keys as accounting/TC_CACC_157. Not seen live yet.
// TODO live: the Tax Rate grid columns are found by their headings (Payee Category, Threshold Limit, TDS With PAN %,
// Without PAN %); the TDS popup of the Payment voucher has no known selector.
// QUESTION (sheet, UNVERIFIED): exact Payee Category values and where the TDS popup opens in the Payment voucher.
// Settings: Enable TDS = Yes (the fixture puts any change back).
// Destructive: creates two ledgers and one TDS category (kept: this run's own; the TDS list has no known delete).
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
const TODAY = (() => { const d = new Date(); return new RegExp(`${pad2(d.getDate())}[-/]${pad2(d.getMonth() + 1)}[-/]${d.getFullYear()}`); })();

/** Ledger Master window of a voucher line: search and take the ledger (accounting/TC_CACC_157). */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

test('Create a TDS category with section, rate and threshold → Master > TDS > Create: QA_TDS_194C, 194C, 194, posting ledger, Individual/HUF 30000 1% / 20% → F10 → listed; reopened the same → offered in the Payment voucher TDS category dropdown',
  { tag: ['@TC_CMAS_176', '@p2', '@masters', '@tds'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_176', createsData: true });
  const cat = os.freshName('QA_TDS_194C');
  const expense = os.freshName('QA_TDSExp_176');
  const party = os.freshName('QA_TDSParty_176');
  const pan = `AAAPQ${String(Date.now()).slice(-4)}K`;
  let said = '';

  try {
    await test.step('Precondition: Enable TDS = Yes; an Indirect Expense ledger for TDS posting exists', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Enable TDS = Yes');
      await newLedger(app, expense, 'Indirect Expenses');
    });

    await test.step('1. Open Master > TDS and click Create (or F2)', async () => {
      await tdsList(app);
      await app.press('F2', { note: 'Create (F2)' });
      await app.sleep(3);
      if (!app.failed) expect(app.page.url(), 'the Create form is open (/TDS/Create)').toMatch(/\/TDS\/Create/i);
    });

    await test.step('2. TDS Category Name: QA_TDS_194C', async () => {
      await app.fill(FCN('tDSCategoryName'), cat, { note: `TDS Category Name ${cat}` });
    });

    await test.step("3. Effective Date: keep today's date", async () => {
      const d = await app.page.locator(FCN('effectiveDate')).first().inputValue().catch(() => '');
      await app.note(`Effective Date: '${d}'`);
      if (!app.failed) expect(d, "Effective Date is today's date").toMatch(TODAY);
    });

    await test.step('4. Section Code: 194C', async () => {
      await app.fill(FCN('sectionCode'), '194C', { note: 'Section Code 194C' });
    });

    await test.step('5. Payment Code: 194 (up to 3 digits)', async () => {
      await app.fill(FCN('paymentCode'), '194', { note: 'Payment Code 194' });
    });

    await test.step('6. TDS Posting Ledger: pick the Indirect Expense ledger', async () => {
      await app.click(FCN('LedgerName'), { note: 'TDS Posting Ledger' });
      await app.fill(FCN('LedgerName'), expense, { note: `Search ${expense}` });
      await app.sleep(2.5);
      await app.click(`xpath=(//*[self::li or self::div or self::span or self::td or self::mat-option][normalize-space()="${expense}"][not(self::input)])[last()]`, { note: `Ledger ${expense}` });
      await app.sleep(1.5);
      await app.assertValue(FCN('LedgerName'), expense);
    });

    await test.step('7. Tax Rate grid row 1: Payee Category Individual/HUF, Threshold Limit 30000, TDS With PAN % 1, Without PAN % 20', async () => {
      await gridSet(app, /payee\s*category/i, 'Individual/HUF', { option: /individual/i });
      await gridSet(app, /threshold/i, '30000');
      await gridSet(app, /with\s*pan/i, '1');
      await gridSet(app, /without\s*pan/i, '20');
    });

    await test.step('8. Press F10 / click Save', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save (F10)' });
      await app.sleep(3);
      said = await saidSince(app, t0);
      await app.note(`The app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, 'a save message is shown').toMatch(/sav|success/i);
      await tdsList(app);
      await app.fill('xpath=(//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]', cat, { note: `Search ${cat}` });
      await app.sleep(2.5);
      if (!app.failed) expect(await app.page.locator(`xpath=${tdsRow(cat)}`).count(), `${cat} is in the TDS list`).toBe(1);
      // Reopening shows the same section, payment code, ledger and rate row
      await app.click(`xpath=${tdsRow(cat)}`, { note: `Row ${cat}` });
      await app.click(`xpath=(${tdsRow(cat)}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit")])[1]`, { note: `Edit ${cat}` });
      await app.sleep(3);
      const v = async (ctl: string) => (await app.page.locator(FCN(ctl)).first().inputValue().catch(() => '')).trim();
      const r = await gridRow(app, 0);
      await app.note(`Reopened: section ${await v('sectionCode')}, payment ${await v('paymentCode')}, ledger ${await v('LedgerName')}, rate row ${JSON.stringify(r)}`);
      if (!app.failed) {
        expect(await v('tDSCategoryName'), 'name').toBe(cat);
        expect(await v('sectionCode'), 'Section Code 194C').toBe('194C');
        expect(await v('paymentCode'), 'Payment Code 194').toBe('194');
        expect(await v('LedgerName'), 'TDS Posting Ledger').toBe(expense);
        const cell = (re: RegExp) => Object.entries(r).find(([k]) => re.test(k))?.[1] ?? '';
        expect(cell(/payee\s*category/i), 'rate row: Payee Category Individual/HUF').toMatch(/individual/i);
        expect(os.num(cell(/threshold/i)), 'rate row: Threshold Limit 30000').toBe(30000);
        expect(os.num(cell(/with\s*pan/i)), 'rate row: TDS With PAN % 1').toBe(1);
        expect(os.num(cell(/without\s*pan/i)), 'rate row: Without PAN % 20').toBe(20);
      }
      await os.home(app);
    });

    await test.step('9. Open Accounting Trans. > Payment, pick a party linked to QA_TDS_194C and an expense, and open the TDS popup', async () => {
      // the party linked to the category: a new creditor, TDS Applicable Yes, TDS Category = this run's category
      await newLedger(app, party, 'Sundry Creditors', true);
      await linkTds(app, party, cat, pan);
      await os.home(app);
      await app.press('Control+F2', { note: 'Payment (Ctrl+F2)' });
      await app.waitText('Payment Voucher');
      await app.press('F2', { ifText: 'Payment Voucher List', note: 'List opened: Create' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Payment Mode: Cash Account' });
      await app.sleep(1.5);
      await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
      await pickLedger(app, party);
      await app.press('Control+A', { target: '#txt-drAmount-0' });
      for (const ch of '50000') await app.press(ch, { target: '#txt-drAmount-0', note: 'Amount 50000 (above the 30000 threshold)' });
      await app.press('Enter', { target: '#txt-drAmount-0' });
      await app.sleep(3);
      // the TDS popup: opened by the voucher itself, else by its TDS button / link
      const popupOpen = async () => /TDS/i.test(((await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])) as string[]).join(' '));
      if (!(await popupOpen())) {
        await app.click('xpath=(//*[self::button or self::a or self::span][contains(normalize-space(.),"TDS")][not(ancestor::*[contains(@class,"sidebar") or contains(@id,"menu")])])[1]', { note: 'Open the TDS popup' });
        await app.sleep(2.5);
      }
      const offered = await app.page.evaluate(() => {
        const out: string[] = [];
        document.querySelectorAll('select').forEach((s) => [...(s as HTMLSelectElement).options].forEach((o) => out.push(o.text.trim())));
        document.querySelectorAll('ngb-modal-window [role=gridcell], ngb-modal-window li, ngb-modal-window option').forEach((e) => out.push(((e as HTMLElement).innerText || '').trim()));
        return out;
      }).catch(() => [] as string[]);
      await app.note(`TDS category choices seen: ${[...new Set(offered)].filter((t) => /tds|194/i.test(t)).join(' | ') || '(none)'}`);
      if (!app.failed) expect(offered, `${cat} is offered in the voucher TDS category dropdown`).toContain(cat);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);   // the Payment voucher is left unsaved
    });
  }
});
