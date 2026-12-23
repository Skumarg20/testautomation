// FE_RD_039: Saving on Default and on an existing template; cancelling Create New   (P2, Functional)
// Expected: Default updates the saved 'Default' template (or creates it once); QA_RD_StockCols is updated without asking
//           a name and keeps its name; cancelled Create New restores the previous selection
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_StockCols (made when missing).
// NOTE: step 1 changes the company's 'Default' stock template (one column unticked): the column is ticked again at the end.
// TODO live: the column to untick ('Closing Qty Valuation' used), the name popup Cancel button.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const COL = 'Closing Qty Valuation';

test('Save on Default / existing / cancelled Create New → Custom Design: Template Default, untick a column, Save → one Default template → Template QA_RD_StockCols, change a column, Save → no name asked, name kept → Create New → cancel the name popup → previous template selected again',
  { tag: ['@FE_RD_039', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_039', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.ensureStockTemplate(app, rd.STOCK_TEMPLATE_NAME);
  const tpl = page.locator(rd.STOCK_TEMPLATE).first();
  try {
    // 1. Default: untick one column, Save
    await rd.openStockAnalysis(app);
    await rd.openStockCustomDesign(app);
    await tpl.selectOption({ label: 'Default' });
    await app.sleep(2);
    if (await page.locator(rd.columnTick(COL)).isChecked().catch(() => false)) await app.click(rd.columnTick(COL), { note: `Untick ${COL}` });
    await app.click(rd.reportButton('Save'), { note: 'Save on Default' });
    await app.sleep(4);
    await rd.openStockCustomDesign(app);
    const defaults = (await rd.selectTexts(page, rd.STOCK_TEMPLATE)).filter((t) => /^default$/i.test(t));
    expect(defaults.length, "Default updates the one saved 'Default' template (never a second copy)").toBe(1);

    // 2. QA_RD_StockCols: change one column, Save -> no name popup, name kept
    await tpl.selectOption({ label: rd.STOCK_TEMPLATE_NAME });
    await app.sleep(2);
    await app.click(rd.columnTick(COL), { note: `Toggle ${COL}` });
    const before = await rd.selectTexts(page, rd.STOCK_TEMPLATE);
    await app.click(rd.reportButton('Save'), { note: 'Save on QA_RD_StockCols' });
    await app.sleep(2);
    expect(await page.locator('ngb-modal-window input[type="text"]:visible, .modal.show input[type="text"]:visible').count(), 'no name is asked').toBe(0);
    await app.sleep(3);
    await rd.openStockCustomDesign(app);
    expect(await rd.selectTexts(page, rd.STOCK_TEMPLATE), 'QA_RD_StockCols keeps its name, no new template').toEqual(before);

    // 3. Create New -> cancel the name popup -> previous selection restored
    await tpl.selectOption({ label: rd.STOCK_TEMPLATE_NAME });
    await app.sleep(2);
    await tpl.selectOption('-1');
    await app.click(rd.reportButton('Save'), { optional: true, note: 'Save (asks the name for Create New)' });
    await app.sleep(1.5);
    await app.click('xpath=(//ngb-modal-window | //*[contains(@class,"modal") and contains(@class,"show")])[last()]//button[normalize-space(.)="Cancel" or normalize-space(.)="Close" or contains(@class,"close")]', { insideModal: true, note: 'Cancel the name popup' });
    await app.sleep(1.5);
    await app.screenshot('FE_RD_039');
    expect(await rd.shown(page, rd.STOCK_TEMPLATE), 'cancelled Create New restores the previous selection').toBe(rd.STOCK_TEMPLATE_NAME);
  } finally {
    await app.cleanup(async () => {
      // put the Default template's column back
      await rd.openStockAnalysis(app);
      await rd.openStockCustomDesign(app);
      await tpl.selectOption({ label: 'Default' }).catch(() => undefined);
      await app.sleep(2);
      if (!(await page.locator(rd.columnTick(COL)).isChecked().catch(() => true))) {
        await app.click(rd.columnTick(COL), { note: `Tick ${COL} again (put back)` });
        await app.click(rd.reportButton('Save'), { note: 'Save Default (put back)' });
        await app.sleep(3);
      }
    });
  }
});
