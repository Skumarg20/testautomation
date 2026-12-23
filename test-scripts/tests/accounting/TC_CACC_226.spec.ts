// TC_CACC_226: Journal crediting a TDS-applicable creditor charges TDS   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run):
//  - an expense ledger QA_Exp_CACC_226_<time> under Indirect Expenses (the sheet's QA_Exp_BankCharges is not in the company),
//  - a creditor QA_TDS_Cred_CACC_226_<time> (Sundry Creditors, from the purchase 'Select Party' window as
//    outstandingMoreSteps.createSupplier), then in Modify Party: TDS Applicable = Yes, the first TDS Category offered,
//    PAN filled (a test PAN of its own per run).
// Data notes: company QA GST Billing General. Field captions 'TDS Applicable' / 'TDS Category' / 'PAN' come from
// backend/knowledge/accounts.yaml (ids TDSApplicable, tdscategorylinkid; shown when Control Room 4048 'Enable TDS' = Yes).
// Settings: Enable TDS = Yes (put back by the fixture after the test).
// Destructive: creates two ledgers and saves one journal, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const LAST = '(//ngb-modal-window)[last()]';
const AMOUNT = 10000;
type VRow = { ledger: string; dr: number; cr: number };

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=${LAST}//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

/** Journal line `i`: Cr/Dr, ledger, amount, Enter. */
async function line(app: App, i: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Cr/Dr' });
  await app.click(`xpath=(//div[@row-index="${i}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${i + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  await app.click(`xpath=(//div[@row-index="${i}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${i + 1}` });
  await app.sleep(1);
  await digits(app, `#txt-${col}-${i}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${i}`, note: `${side} ${amount}` });
  await app.sleep(2.5);
}

async function voucherRows(app: App): Promise<VRow[]> {
  const raw = (await app.page.evaluate(() => {
    const out: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header') || r.closest('[class*="floating"]')) return;
      const k = r.getAttribute('row-index')!;
      out[k] = out[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const t = ((inp && inp.value) || (c as HTMLElement).innerText || '').trim();
        if (t) out[k][c.getAttribute('col-id')!] = t;
      });
    });
    return Object.values(out);
  })) as Record<string, string>[];
  const rows = raw.filter((r) => (r.ledgerLinkID || '').trim())
    .map((r) => ({ ledger: r.ledgerLinkID.trim(), dr: os.num(r.drAmount), cr: os.num(r.crAmount) }));
  await app.note(`Voucher lines: ${JSON.stringify(rows)}`);
  return rows;
}

const sum = (xs: number[]) => Math.round(xs.reduce((s, x) => s + x, 0) * 100) / 100;

/** In the open 'Select Party' window: Create/F2 a ledger `name` in the account group `group`; ends on the dashboard. */
async function newLedgerInGroup(app: App, name: string, group: string): Promise<void> {
  await os.newSaleBill(app);
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { insideModal: true, note: `Ledger Name ${name}` });
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', group.slice(0, 11), { insideModal: true, note: `Account Group ${group}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a or self::span or self::div][normalize-space()="${group}"]`, { insideModal: true, note: group });
  await app.assertValue('#drpAccountGroup', group);
  await app.press('F10', { target: '#txtlegername', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Ledger Master (Alt+L) > the ledger > Edit: 'Modify Party' is open. */
async function openLedgerEdit(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
  await app.click(row, { note: `Ledger ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
}

const byLabel = (label: string, tag = 'select') => `xpath=(//*[normalize-space(text())="${label}"]/following::${tag}[1])[1]`;

/** Modify Party: TDS Applicable = Yes, the first TDS Category, PAN; F10. Returns the category chosen. */
async function makeTdsApplicable(app: App, name: string, pan: string): Promise<string> {
  await openLedgerEdit(app, name);
  await app.select(byLabel('TDS Applicable'), 'Yes', { note: 'TDS Applicable = Yes' });
  await app.sleep(1.5);
  const cat = await app.page.locator(byLabel('TDS Category')).first().evaluate((e) =>
    [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => t && !/^(select|--)/i.test(t)) || '').catch(() => '');
  expect(cat, 'a TDS category is offered (QUESTION: no QA TDS category is known; the first one offered is used)').toBeTruthy();
  await app.select(byLabel('TDS Category'), cat, { note: `TDS Category = ${cat}` });
  await app.fill(byLabel('PAN', 'input'), pan, { note: `PAN ${pan}` });
  await app.press('F10', { note: 'F10 Update the party' });
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await os.home(app);
  return cat;
}

test('Journal crediting a TDS-applicable creditor charges TDS → Enable TDS = Yes → new TDS creditor → Journal Dr expense 10,000 / Cr creditor 10,000 → TDS = 10,000 x rate to TDS Payable (Cr) → creditor credited net → Dr = Cr',
  { tag: ['@TC_CACC_226', '@p2', '@accounting', '@tds'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_226', createsData: true });
  const expense = os.freshName('QA_Exp_CACC_226');
  const creditor = os.freshName('QA_TDS_Cred_CACC_226');
  const pan = `AAAPQ${String(Date.now()).slice(-4)}K`;
  let rate = 0;
  let tdsAmt = 0;

  await test.step('Precondition: Enable TDS = Yes; a new expense ledger and a new TDS-applicable creditor (TDS category, PAN)', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Enable TDS = Yes');
    await newLedgerInGroup(app, expense, 'Indirect Expenses');
    await os.home(app);
    await app.press('Alt+p', { note: 'Purchase bill: its Select Party window makes the creditor' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await om.createSupplier(app, creditor);
    await os.home(app);
    const cat = await makeTdsApplicable(app, creditor, pan);
    await app.note(`TEST DATA: ${creditor} TDS Applicable, category ${cat}, PAN ${pan}`);
  });

  await test.step('1. Open Accounting Trans. > Journal > Create.', async () => {
    await os.home(app);
    await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Journal Voucher');
    await app.sleep(2);
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  });

  await test.step('2. Line 1: Dr QA_Exp_BankCharges (or a contract expense), Amount 10000, Enter.', async () => {
    await line(app, 0, 'Dr', expense, AMOUNT);
  });

  await test.step('3. Line 2: Cr the TDS creditor, Amount 10000, Enter.', async () => {
    await line(app, 1, 'Cr', creditor, AMOUNT);
    // a Bill Adjustment window of the creditor line is not what this case checks: keep it as offered
    if (/Bill Adjustment/.test(await om.windowsText(app))) await os.adjSave(app, 'Yes');
  });

  await test.step('4-5. Look for the TDS calculation popup / rows. Check TDS amount = 10000 x the category rate.', async () => {
    const txt = (await om.windowsText(app)).replace(/\s+/g, ' ');
    await app.screenshot('TC_CACC_226_tds');
    await app.note(`TDS window: ${txt.slice(0, 400)}`);
    const rows = await voucherRows(app);
    expect(/TDS/i.test(txt) || rows.some((r) => /TDS/i.test(r.ledger)), 'TDS is calculated (TDS popup or TDS rows)').toBe(true);
    // QUESTION: the category rate is read from the TDS popup (the rate of the category the app applied), not from Master > TDS
    const m = txt.match(/(\d+(?:\.\d+)?)\s*%/);
    rate = m ? parseFloat(m[1]) : 0;
    expect(rate, 'the TDS rate of the category is shown').toBeGreaterThan(0);
    const tdsRow = rows.find((r) => /TDS/i.test(r.ledger));
    const am = txt.match(/TDS\s*Amount\D{0,20}([\d,]+\.\d{2})/i);
    tdsAmt = tdsRow ? tdsRow.cr || tdsRow.dr : os.num(am ? am[1] : '');
    expect(Math.abs(tdsAmt - (AMOUNT * rate) / 100), `TDS amount = ${AMOUNT} x ${rate}% (to the rupee)`).toBeLessThanOrEqual(1);
  });

  await test.step('6. Confirm; look at the grid: TDS Payable line and the creditor amount.', async () => {
    if (/TDS/i.test(await om.windowsText(app))) {
      const ok = `xpath=${LAST}//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Save" or contains(normalize-space(),"F10")]`;
      if (await app.page.locator(ok).count()) await app.click(ok, { insideModal: true, note: 'Confirm the TDS window' });
      else await app.press('F10', { note: 'Confirm the TDS window (F10)' });
      await app.sleep(2.5);
    }
    const rows = await voucherRows(app);
    const tds = rows.find((r) => /TDS/i.test(r.ledger));
    expect(tds, 'a TDS Payable line is in the grid').toBeTruthy();
    expect(tds!.cr, 'TDS is posted to the TDS Payable ledger on the Cr side').toBe(tdsAmt);
    expect(rows.find((r) => r.ledger === creditor)?.cr, `the creditor is credited net (${AMOUNT} - TDS)`).toBe(AMOUNT - tdsAmt);
    expect(sum(rows.map((r) => r.dr)), 'Dr total = Cr total').toBe(sum(rows.map((r) => r.cr)));
  });

  await test.step('7. Press F10 / End to Save.', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the journal (F10)' });
    for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    expect(`${await toasts()} ${await om.windowsText(app)}`, 'the journal is saved').toMatch(/Saved Successfully|Select Format/i);
  });

  await os.home(app);
});
