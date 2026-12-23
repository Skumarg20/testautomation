// TC_CACC_227: Advance payment to a TDS-applicable supplier deducts advance TDS   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a supplier QA_TDS_Sup_CACC_227_<time> (Sundry Creditors, from the purchase
// 'Select Party' window as outstandingMoreSteps.createSupplier), then in Modify Party: TDS Applicable = Yes, the first
// TDS Category offered, PAN (a test PAN of its own per run).
// Data notes: company QA GST Billing General. The sheet's Cr ledger QA_Bank_1 is not known in the company: the Cr line
// is the Cash ledger. The supplier line's Bill Adjustment (a Dr party line in a payment) is saved as Reference Type
// 'Advance' (no bill: the sheet's "advance, no bill"), as accounting/TC_CACC_123 does.
// Settings: Enable TDS = Yes, Is double entry required = Yes (both put back by the fixture after the test).
// Destructive: creates a ledger and saves one payment voucher, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const LAST = '(//ngb-modal-window)[last()]';
const AMOUNT = 50000;
const CASH = 'Cash';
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
const byLabel = (label: string, tag = 'select') => `xpath=(//*[normalize-space(text())="${label}"]/following::${tag}[1])[1]`;

/** Ledger Master > the ledger > Edit (Modify Party): TDS Applicable = Yes, the first TDS Category, PAN; F10. */
async function makeTdsApplicable(app: App, name: string, pan: string): Promise<string> {
  await pur.openLedgerList(app, name);
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
  await app.click(row, { note: `Ledger ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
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

test('Advance payment to a TDS-applicable supplier deducts advance TDS → Enable TDS, double entry → Payment Dr new TDS supplier 50,000 (advance) → advance TDS rows → Cr Cash net → save → totals balance → advance TDS offered on the next purchase',
  { tag: ['@TC_CACC_227', '@p3', '@accounting', '@tds'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_227', createsData: true });
  const supplier = os.freshName('QA_TDS_Sup_CACC_227');
  const pan = `AAAPQ${String(Date.now()).slice(-4)}L`;
  let tdsAmt = 0;

  await test.step('Precondition: Enable TDS = Yes, Double Entry Required = Yes, a new supplier with TDS Applicable = Yes and a TDS category', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Enable TDS = Yes');
    await app.ensureSetting('Is double entry required = Yes');
    await os.home(app);
    await app.press('Alt+p', { note: 'Purchase bill: its Select Party window makes the supplier' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await om.createSupplier(app, supplier);
    await os.home(app);
    const cat = await makeTdsApplicable(app, supplier, pan);
    await app.note(`TEST DATA: ${supplier} TDS Applicable, category ${cat}, PAN ${pan}`);
  });

  await test.step('1. Open Accounting Trans. > Payment > Create; switch the radio to Double.', async () => {
    await os.home(app);
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Payment Voucher');
    await app.sleep(2);
    await app.clickText('Double Entry', { note: 'Radio: Double' });
    await app.sleep(2);
    await app.assertVisible('[formcontrolname="voucherNo"]', { note: 'double entry: Voucher No. is shown' });
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  });

  await test.step('2. Line 1: Dr the TDS supplier, Amount 50000 (advance, no bill), Enter.', async () => {
    await line(app, 0, 'Dr', supplier, AMOUNT);
    if (/Bill Adjustment/.test(await om.windowsText(app))) {
      await app.select('#drpRefType', 'Advance', { insideModal: true, note: 'Reference Type = Advance (no bill)' });
      await app.sleep(1);
      await os.adjSave(app, 'Yes');
      await app.clickText('Proceed', { optional: true, insideModal: true });
      await app.sleep(1.5);
    }
  });

  await test.step('3. Look for the advance TDS popup / rows.', async () => {
    const txt = (await om.windowsText(app)).replace(/\s+/g, ' ');
    await app.screenshot('TC_CACC_227_advance_tds');
    await app.note(`Windows after line 1: ${txt.slice(0, 400)}`);
    if (/TDS/i.test(txt)) {
      const am = txt.match(/TDS\s*Amount\D{0,20}([\d,]+\.\d{2})/i);
      tdsAmt = os.num(am ? am[1] : '');
      const ok = `xpath=${LAST}//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Save" or contains(normalize-space(),"F10")]`;
      if (await app.page.locator(ok).count()) await app.click(ok, { insideModal: true, note: 'Confirm the advance TDS window' });
      else await app.press('F10', { note: 'Confirm the advance TDS window (F10)' });
      await app.sleep(2.5);
    }
    const rows = await voucherRows(app);
    const tds = rows.find((r) => /TDS/i.test(r.ledger));
    expect(/TDS/i.test(txt) || !!tds, 'TDS popup / rows appear for the advance on line 1').toBe(true);
    if (tds) tdsAmt = tds.cr || tds.dr;
    expect(tdsAmt, 'an advance TDS amount is deducted').toBeGreaterThan(0);
  });

  await test.step('4. Line 2: Cr QA_Bank_1 for the net amount.', async () => {
    const before = await voucherRows(app);
    const net = sum(before.map((r) => r.dr)) - sum(before.map((r) => r.cr));
    expect(net, `net amount = ${AMOUNT} - TDS`).toBe(AMOUNT - tdsAmt);
    await line(app, before.length, 'Cr', CASH, net);
    const rows = await voucherRows(app);
    expect(sum(rows.map((r) => r.dr)), 'totals balance: Dr = Cr').toBe(sum(rows.map((r) => r.cr)));
    expect(rows.find((r) => /TDS/i.test(r.ledger))?.cr, 'TDS Payable is posted (Cr)').toBe(tdsAmt);
    expect(rows.find((r) => r.ledger === supplier)?.dr, 'the supplier advance is posted (Dr)').toBe(AMOUNT);
  });

  await test.step('5. Press F10 / End to Save.', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the payment (F10)' });
    for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    expect(`${await toasts()} ${await om.windowsText(app)}`, 'the payment is saved').toMatch(/Saved Successfully|Select Format/i);
    await os.home(app);
  });

  await test.step("6. Later, on the supplier's purchase / TDS adjustment, check that the advance TDS is offered.", async () => {
    // QUESTION: how the TdsAdjustment popup opens on a purchase (getTdsadjustmentDetils) is not recorded; the new purchase bill
    // of the supplier is opened and the windows it shows are read. The bill is left unsaved.
    await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await pur.pickParty(app, supplier);
    await app.sleep(4);
    const txt = (await om.windowsText(app)).replace(/\s+/g, ' ');
    await app.screenshot('TC_CACC_227_tds_adjustment');
    expect(txt, 'the TDS adjustment popup offers the advance TDS').toMatch(/TDS/i);
    expect(os.num((txt.match(/([\d,]+\.\d{2})/g) || []).find((x) => os.num(x) === tdsAmt) || ''), `the advance TDS ${tdsAmt} is shown`).toBe(tdsAmt);
  });

  await os.home(app);
});
