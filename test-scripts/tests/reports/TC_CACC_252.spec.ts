// TC_CACC_252: Closing Stock Valuation opens from Profit & Loss with a To date and export buttons   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW supplier QA_Supplier_CACC_252_<time> and a purchase bill of QA_Item_Exempt
// 20 x 50 = 1,000 today (om.purchaseBill), so the closing stock is not zero.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA_Item_GST12 purchase is replaced by the 0% item the
// purchase steps were seen live with). Profit & Loss: route /report/profitloss, 'Stock Valuation' dialog (No / Current Date /
// All Days), h1 'Trading, Profit and Loss Account', incomes in col-id Second / SecondTotalAmount / SecondAmount
// (e2e_specs/accounting-reports.md, live 08-Oct-2026; reports/TC_COTH_181). Closing Stock Valuation route
// /report/profitloss/closingstock, heading 'Closing Stock Valuation', toolbar link titled 'Export' (notifications-export.md, live).
// The grid total and the P&L line are compared with each other (both read at run time), the sheet's own check.
// QUESTION: Enter on the Closing Stock line as the drill-down key is UNVERIFIED in the sheet; a double-click is tried after it.
// Destructive: creates a supplier and a purchase bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

const CS_CELL = 'xpath=(//div[@col-id="Second"][contains(normalize-space(),"Closing Stock")])[1]';

test('Closing Stock Valuation opens from Profit & Loss with a To date and export buttons',
  { tag: ['@TC_CACC_252', '@p2', '@reports', '@profitloss'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_252', createsData: true });
  const supplier = os.freshName('QA_Supplier_CACC_252');
  const inv = os.freshName('QA252').replace('_', '');
  let plStock = NaN;

  await test.step('Precondition: items in stock (e.g. QA_Item_GST12 purchased) so the closing stock is not zero', async () => {
    await app.useCompany(os.COMPANY);
    await om.purchaseBill(app, supplier, inv, 1000);
  });

  await test.step('1. Open Report > Combined Report > Accounts Report tab > Final Account > Profit & Loss', async () => {
    await os.home(app);
    await app.openScreen('report');
    await app.clickText('Accounts Report', { note: 'Accounts Report tab' });
    await app.sleep(1.5);
    await app.clickText('Final Account', { optional: true, note: 'Final Account group' });
    await app.sleep(1);
    await app.clickText('Profit & Loss', { note: 'Profit & Loss' });
    await app.waitText('Stock Valuation');
  });

  await test.step("2. At the 'Stock Valuation: Update Balance Sheet Stock?' prompt choose 'Current Date'", async () => {
    await app.click('xpath=//ngb-modal-window[contains(.,"Stock Valuation")]//button[normalize-space()="Current Date"]', { insideModal: true, note: 'Current Date' });
    await app.waitText('Trading, Profit and Loss Account');
    await app.sleep(4);
  });

  await test.step("3. Note the amount on the 'Closing Stock' line of the P&L", async () => {
    const read = async (col: string) => os.num(await app.page.locator(`xpath=(//div[@col-id="Second"][contains(normalize-space(),"Closing Stock")]/following-sibling::div[@col-id="Second${col}"])[1]`).innerText().catch(() => ''));
    plStock = (await read('TotalAmount')) || (await read('Amount'));
    await app.note(`P&L Closing Stock: ${plStock}`);
    await app.screenshot('TC_CACC_252_pl');
    expect(plStock, 'the Closing Stock line has an amount (stock was purchased)').toBeGreaterThan(0);
  });

  await test.step("4. Move the cursor to the 'Closing Stock' line and press Enter", async () => {
    await app.click(CS_CELL, { note: 'Closing Stock line' });
    await app.press('Enter', { target: CS_CELL, note: 'Enter on Closing Stock' });
    await app.sleep(4);
    if (!/closingstock/i.test(app.page.url())) {
      await app.dblclick(CS_CELL, { note: 'Double-click the line (Enter did not open it)' });
      await app.sleep(4);
    }
  });

  let gridTotal = NaN;
  await test.step('5. Read the title, the date label and the buttons of the page that opens', async () => {
    await app.waitText('Closing Stock Valuation', { note: "a page titled 'Closing Stock Valuation' opens" });
    await app.sleep(3);
    await app.screenshot('TC_CACC_252_closing');
    const body = (await app.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
    const fy = rs.fyStart();
    const fyEnd = `31-03-${Number(fy.slice(-4)) + 1}`;
    expect(body, `the date label shows the financial-year range '<from> -To- <to>' (${fy} -To- ${fyEnd})`).toMatch(new RegExp(`${fy}\\s*-\\s*To\\s*-\\s*${fyEnd}`, 'i'));
    await app.assertVisible('xpath=(//*[@title="Export" or @title="Excel" or @title="PDF"][not(ancestor::ngb-modal-window)])[1]', { note: 'export buttons are shown in the header' });
    await app.assertVisible("xpath=(//*[normalize-space(.)='Custom Design' or @title='Custom Design'][not(ancestor::ngb-modal-window)])[1]", { note: "'Custom Design' is shown in the header" });
    const g = await rs.readGrid(app);
    const items = g.rows.filter((r) => !/total/i.test(Object.values(r).join(' ')));
    expect(items.length, 'the grid (reportGrid) lists items and their value').toBeGreaterThan(0);
    const total = rs.totalRow(g) ?? g.rows.find((r) => /^total/i.test(Object.values(r).join(' ').trim()));
    const valueKey = total && Object.keys(total).filter((k) => !k.startsWith('col:') && /value|amount|closing/i.test(k)).pop();
    gridTotal = total && valueKey ? os.num(total[valueKey]) : NaN;
    await app.note(`Closing Stock Valuation total: ${gridTotal} (${valueKey ?? 'no value column'})`);
  });

  await test.step('6. Compare the grid total with the amount noted in step 3', async () => {
    expect(gridTotal, 'the grid total equals the Closing Stock line of the P&L').toBeCloseTo(plStock, 2);
  });

  await test.step('7. Press Back', async () => {
    await app.click('xpath=(//a[@title="Back"] | //button[@title="Back"])[not(ancestor::ngb-modal-window)][1]', { note: 'Back' });
    await app.sleep(3);
    await app.click('xpath=//ngb-modal-window[contains(.,"Stock Valuation")]//button[normalize-space()="No"]', { optional: true, insideModal: true, timeoutMs: 5000, note: 'Stock Valuation prompt again: No' });
    expect(app.page.url(), 'Back returns to Profit & Loss (/report/profitloss/)').toMatch(/\/report\/profitloss\/?(\?|$|#)/i);
  });

  await os.home(app);
});
