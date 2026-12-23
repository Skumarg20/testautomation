// TC_CACC_225: Payment double entry to a GSTIN ledger in GST mode opens the GST expense popup   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used the shared QA_Supplier_Reg, asserted only the
// word 'GST' after the popup and never saved or reopened the voucher.
// Test data the script makes itself: a NEW supplier per run (QA_Supplier_CACC_225_<time>, Sundry Creditors, made from
// the purchase 'Select Party' window as outstandingMoreSteps.createSupplier), then made Registered with a test GSTIN
// (testData.ensureSupplierGstin, a PAN of its own per run so the GSTIN is not one another ledger already has).
// Data notes: company QA GST Billing General (GST mode, the sheet's company). The sheet's Cr ledger QA_Bank_1 is not
// known in the company: the Cr line is the Cash ledger (the bank / cash choice is not what the case checks).
// Settings: Is double entry required = Yes (put back by the fixture after the test).
// Destructive: saves one payment voucher in the QA company (left in place: the sheet's last step reopens it).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';

const LAST = '(//ngb-modal-window)[last()]';
const CASH = 'Cash';
type VRow = { ledger: string; dr: number; cr: number };

/** Ledger Master window of a voucher line: search and take the ledger. */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=${LAST}//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Type an amount digit by digit (the voucher grid keeps only typed keys). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

/** Double-entry line `i`: Cr/Dr, ledger, amount, Enter. */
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
  await app.sleep(2);
}

/** The lines of the open voucher grid (ledger, Dr, Cr), read from the page. */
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

const taxLines = (rows: VRow[]) => rows.filter((r) => /CGST|SGST|IGST|UTGST|Input/i.test(r.ledger));
const sum = (xs: number[]) => Math.round(xs.reduce((s, x) => s + x, 0) * 100) / 100;

test('Payment double entry to a GSTIN ledger in GST mode opens the GST expense popup → Dr new GSTIN supplier 1,000 → GST expense popup (HSN, rate) → input tax lines → Cr Cash → Dr = Cr → save → reopened voucher shows the same tax lines',
  { tag: ['@TC_CACC_225', '@p2', '@accounting', '@voucher-gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_225', createsData: true });
  const supplier = os.freshName('QA_Supplier_CACC_225');
  const pan = `AAACQ${String(Date.now()).slice(-4)}R`;
  let tax: VRow[] = [];

  await test.step('Precondition: QA GST Billing General, Double Entry Required = Yes, a new QA_ supplier with a GSTIN', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Is double entry required = Yes');
    await os.home(app);
    await app.press('Alt+p', { note: 'Purchase bill: its Select Party window makes the supplier' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await om.createSupplier(app, supplier);
    await os.home(app);
    await td.ensureSupplierGstin(app, supplier, 'QA_Supplier', pan);
  });

  await test.step('1. Open Accounting Trans. > Payment > Create and switch the radio to Double.', async () => {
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
  });

  await test.step('2. If a GST / RCM select is shown, choose GST.', async () => {
    // QUESTION: the refs say the GST / RCM select is shown for Journal only; how a Payment double entry is put in GST mode is not confirmed
    const picked = await app.page.evaluate(() => {
      const s = [...document.querySelectorAll('select')].filter((e) => (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window'))
        .find((e) => { const o = [...(e as HTMLSelectElement).options].map((x) => x.text.trim().toUpperCase()); return o.includes('GST') && o.includes('RCM'); }) as HTMLSelectElement | undefined;
      if (!s) return '';
      const opt = [...s.options].find((x) => x.text.trim().toUpperCase() === 'GST')!;
      s.value = opt.value; s.dispatchEvent(new Event('change', { bubbles: true }));
      return opt.text.trim();
    });
    await app.note(picked ? `GST / RCM select shown: chose ${picked}` : 'No GST / RCM select on the payment');
  });

  await test.step(`3. Line 1: Dr QA_Supplier_Reg (or the expense), Amount 1000, Enter.`, async () => {
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await app.sleep(1.5);
    await line(app, 0, 'Dr', supplier, 1000);
  });

  await test.step('4. Look for the GST expense popup; check its HSN and tax rate fields.', async () => {
    let txt = '';
    for (let t = 0; t < 16 && !/HSN/i.test(txt); t++) { txt = await om.windowsText(app); if (!/HSN/i.test(txt)) await app.sleep(0.5); }
    await app.screenshot('TC_CACC_225_gst_popup');
    expect(txt, 'the GST expense popup opens (the ledger has a GSTIN, the voucher is in GST mode)').toMatch(/HSN/i);
    expect(txt, 'the popup has a tax rate field').toMatch(/Rate|GST\s*%|Tax/i);
  });

  await test.step('5. Enter / accept HSN and tax and confirm.', async () => {
    // the values the app proposes (the ledger's HSN and GST rate, GetGstExpenseDetails) are accepted as they are
    const ok = `xpath=${LAST}//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Save" or contains(normalize-space(),"F10")]`;
    if (await app.page.locator(ok).count()) await app.click(ok, { insideModal: true, note: 'Confirm the GST expense popup' });
    else await app.press('F10', { note: 'Confirm the GST expense popup (F10)' });
    await app.sleep(2.5);
    expect(/HSN/i.test(await om.windowsText(app)), 'the GST expense popup is closed').toBe(false);
  });

  await test.step('6. Look at the grid: input tax lines (CGST + SGST or IGST).', async () => {
    const rows = await voucherRows(app);
    tax = taxLines(rows);
    const names = tax.map((r) => r.ledger).join(' ');
    expect(tax.length, 'input tax lines are added').toBeGreaterThan(0);
    expect(/IGST/i.test(names) || (/CGST/i.test(names) && /SGST|UTGST/i.test(names)), 'CGST + SGST, or IGST').toBe(true);
    expect(tax.every((r) => r.dr > 0), 'input tax lines are on the Dr side').toBe(true);
  });

  await test.step('7. Cr QA_Bank_1 for the total and look at the footer totals.', async () => {
    const before = await voucherRows(app);
    const total = sum(before.map((r) => r.dr)) - sum(before.map((r) => r.cr));
    const i = before.length;
    await line(app, i, 'Cr', CASH, total);
    const rows = await voucherRows(app);
    expect(sum(rows.map((r) => r.dr)), 'Dr total = Cr total after the Cr line').toBe(sum(rows.map((r) => r.cr)));
    expect(rows.find((r) => r.ledger === CASH)?.cr, `Cr ${CASH} = the Dr total`).toBe(total);
  });

  await test.step('8. Press F10 / End to Save, then reopen the voucher.', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the payment (F10)' });
    for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    expect(`${await toasts()} ${await om.windowsText(app)}`, 'the payment is saved').toMatch(/Saved Successfully|Select Format/i);
    await os.home(app);
    await app.openScreen('payment', { note: 'Payment Voucher List' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    const cell = `xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${supplier}"]])[1]//div[@col-id="tmp_ledgername"]`;
    await app.click(cell, { note: `Payment of ${supplier}` });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    const again = taxLines(await voucherRows(app));
    expect(again.map((r) => `${r.ledger} ${r.dr}`).sort(), 'the reopened voucher shows the same tax lines').toEqual(tax.map((r) => `${r.ledger} ${r.dr}`).sort());
  });

  await os.home(app);
});
