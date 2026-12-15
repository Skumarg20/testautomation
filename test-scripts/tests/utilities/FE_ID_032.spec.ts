// FE_ID_032: Closing the editor with unsaved changes asks before discarding   (P2, Negative)
// Expected: a confirmation (AlertMsg.exitInvoiceDesigner) appears; No keeps the editor open with the change; Yes closes
//           without saving; reopening shows the old title. Without changes the editor closes with no question.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom design QA_ID_Name_01 (made when missing). The confirmation text seen live 11-Dec-2026
// (lib/invoiceDesign.ts closeEditor): 'You have unsaved changes. Do you want to exit without saving?'.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Name_01';
const ASK = 'Do you want to exit without saving?';

test('Close the editor with unsaved changes → Invoice Template → Sale Bill → pencil → Title Text QA unsaved → close → confirmation → No → still open with the change → close → Yes → closed → reopen → old title → close with no change → no question',
  { tag: ['@FE_ID_032', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_032', createsData: false });
  const page = app.page;
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);
  await ids.ensureCustom(app, NAME);

  // 1. Pencil; change Title Text
  await ids.editCustom(app, NAME);
  const title = page.locator(ids.TITLE);
  const old = await title.inputValue();
  await ids.setTitle(app, 'QA unsaved');

  // 2. Close; No: the editor stays open with the change
  await page.locator('ngb-modal-window button.close').first().click();
  await app.waitText(ASK);
  await app.screenshot('FE_ID_032_ask');
  await page.locator('ngb-modal-window #btnNo').last().click();
  await app.sleep(1.5);
  await expect(title, 'No keeps the editor open').toBeVisible();
  await expect(title, 'with the change').toHaveValue(/^QA unsaved$/i);

  // 3. Close again; Yes: closed without saving
  await page.locator('ngb-modal-window button.close').first().click();
  await app.waitText(ASK);
  await page.locator('ngb-modal-window #btnYes').last().click();
  await expect(title, 'Yes closes the editor').toBeHidden({ timeout: 20000 });

  // 4. Reopen: the old title; close with no change: no question
  await ids.editCustom(app, NAME);
  await expect(title, 'nothing was saved').toHaveValue(old);
  await page.locator('ngb-modal-window button.close').first().click();
  await app.sleep(1.5);
  expect(await page.getByText(ASK).isVisible().catch(() => false), 'no question without changes').toBe(false);
  await expect(title, 'the editor closed').toBeHidden({ timeout: 20000 });
});
