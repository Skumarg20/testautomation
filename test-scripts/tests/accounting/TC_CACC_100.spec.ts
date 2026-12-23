// TC_CACC_100: Receipt from a Bill-by-Bill party opens the Bill Adjustment window after the amount   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// Not destructive in its checked steps (Esc without saving), but it creates its own party and bills.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Column headers of the open Bill Adjustment window. */
async function adjHeaders(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    return m ? [...m.querySelectorAll('.ag-header-cell')].map((h) => ((h as HTMLElement).innerText || '').trim()).filter(Boolean) : [];
  });
}

/** Reference Type shown in the open Bill Adjustment window. */
async function refTypeShown(app: App): Promise<string> {
  return app.page.locator('ngb-modal-window #drpRefType >> visible=true').last()
    .evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim() || '').catch(() => '');
}

test("Receipt from a Bill-by-Bill party opens the Bill Adjustment window after the amount → new Bill-By-Bill debtor with bills 1,000 and 500 → Receipt Cash Account, 500, Enter → 'Bill Adjustment': columns, both bills, Adjusted 0 / Pending 500, Agst Ref → Esc",
  { tag: ['@TC_CACC_100', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_100', createsData: true });
  const party = os.freshName('QA_Party_CACC_100');
  let b1 = '';
  let b2 = '';

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_Debtor (Balancing Method = Bill By Bill) with two pending sale bills.", async () => {
    await app.useCompany(os.COMPANY);
    b1 = await os.saleBill(app, party, 1000, { create: true });
    b2 = await os.saleBill(app, party, 500);
    expect(b2, 'two pending bills').not.toBe(b1);
  });

  await test.step("1-6. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_Debtor, Enter; Date today, Enter; Amount 500, Enter (and Enter on Short Amount if shown)", async () => {
    await os.receiptTo(app, party, 500);   // Alt+R, Receipt Mode Cash Account, the party, 500, Enter on Short Amount; waits for 'Bill Adjustment'
  });

  await test.step("7. Read the window that opens", async () => {
    await app.screenshot('TC_CACC_100_adjustment');
    expect(await os.seen(app, 'Bill Adjustment'), "'Bill Adjustment' window opens after the amount").toBe(true);
    const heads = (await adjHeaders(app)).join(' | ');
    await app.note('Columns: ' + heads);
    expect(heads, 'Ref No / Invoice No. column').toMatch(/Ref No|Invoice No/i);
    expect(heads, 'Due Date column').toMatch(/Due Date/i);
    expect(heads, 'Invoice Amt. column').toMatch(/Invoice Amt/i);
    expect(heads, 'Balance Amt. column').toMatch(/Balance Amt/i);
    expect(heads, 'Adjusted Amt. column').toMatch(/Adjusted Amt/i);
    const rows = await os.adjRows(app);
    expect(rows.map((r) => r.ref), 'both pending bills listed').toEqual(expect.arrayContaining([b1, b2]));
    expect(rows.find((r) => r.ref === b1)?.balance, `${b1} balance 1,000`).toBe(1000);
    expect(rows.find((r) => r.ref === b2)?.balance, `${b2} balance 500`).toBe(500);
    const f = await os.adjFooter(app);
    expect(f.adjusted, "footer 'Adjusted Amount' 0").toBe(0);
    expect(f.pending, "footer 'Pending Amount' 500").toBe(500);
    expect(await refTypeShown(app), "Reference Type 'Agst Ref'").toBe('Agst Ref');
  });

  await test.step("8. Press Esc to close without saving", async () => {
    await os.leave(app);   // Esc without saving
  });


});
