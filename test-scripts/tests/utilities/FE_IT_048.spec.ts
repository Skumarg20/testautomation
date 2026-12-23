// FE_IT_048: Print a Sale Return Credit Note with a chosen format   (P3, Functional)
// Expected: formats Full-Page, Pharma Full Page, Landscape Full Page, Parameter-Page with Preview and Print.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist (careportal:307450, TC_CSAL_112); the newest Credit Note of the Sale Return list (none created).
// 'Print (cancel at browser)': the browser print is not started - the formats and buttons are checked, then Close.
// List: lib/outstandingSteps.saleReturnList (side menu, live-verified in QA GST Billing General). Print button of an opened
// document: button[id^="print"] (tests/purchase/TC_PUR_038).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as os from '../../lib/outstandingSteps';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Sale Return print formats → Sale > Return list → Credit Note → Enter → Print → Select Format offers Full-Page, Pharma Full Page, Landscape Full Page, Parameter-Page → Preview and Print buttons → Close (no print)',
  { tag: ['@FE_IT_048', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_048', createsData: false });
  await id.enterCompany(app, tpl.COMPANY);
  await os.saleReturnList(app);
  await app.click('xpath=(//div[@role="row"][@row-index="0"]//div[@col-id="entryNo"])[1]', { note: 'Newest Credit Note' });
  await app.press('Enter', { note: 'Open the Credit Note' });
  await app.sleep(4);
  await os.okAlerts(app);
  await app.click('xpath=//button[starts-with(@id,"print") and contains(normalize-space(),"Print")]', { note: 'P Print' });
  await app.waitText('Select Format');
  await app.assertOptions('xpath=(//ngb-modal-window)[last()]//select[@id="format"]', 'Full-Page | Pharma Full Page | Landscape Full Page | Parameter-Page');
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Preview")]');
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//button[@id="btn-Print"]');
  await app.screenshot('FE_IT_048');
  await id.closePrint(app);
  await os.home(app);
});
