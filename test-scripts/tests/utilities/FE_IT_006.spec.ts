// FE_IT_006: First sale invoice: choose a GST invoice template with Prev/Next on the Sale Bill list and Set As Default   (P2, Functional)
// Expected: message 'Set Successfully'; the chosen template is the preselected format of the Print window for the first bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Precondition: a QA company with no sale bill yet in the year. The QA companies all have bills, and a new company is not
// made by a test, so the case is SKIPPED at run time when the first-invoice page (Prev. / Next / Set As Default) is not
// shown. Set MB_FIRST_BILL_COMPANY to a QA company without bills to run it. Code: app-firstTemplate.component.ts:229-308.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = process.env.MB_FIRST_BILL_COMPANY || 'QA GST Chemist';

test('First sale invoice template → Sale > Bill (no bill yet) → GST Invoice List → Prev. / Next. → Set As Default → Set Successfully → Create Invoice → save → Select Format = chosen template',
  { tag: ['@FE_IT_006', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_006', createsData: true });
  const page = app.page;
  await id.enterCompany(app, COMPANY);
  // 1. Sale > Bill
  await app.openScreen('sale_list');
  await app.sleep(4);
  // TODO live: Set As Default (defaultTemplateBtn), Prev. / Next. and Create Invoice exact elements (backend/knowledge/sale.yaml)
  const setDefault = page.locator('#defaultTemplateBtn, button:has-text("Set As Default")').first();
  const firstPage = await setDefault.isVisible().catch(() => false);
  test.skip(!firstPage, `${COMPANY} already has sale bills: the first-invoice template page is not shown (needs a QA company without bills - MB_FIRST_BILL_COMPANY)`);
  // 2. Browse with Prev. / Next.
  await app.click('xpath=//button[contains(normalize-space(.),"Next")]', { note: 'Next.' });
  await app.sleep(2);
  await app.click('xpath=//button[contains(normalize-space(.),"Prev")]', { note: 'Prev.' });
  await app.sleep(2);
  await app.click('xpath=//button[contains(normalize-space(.),"Next")]', { note: 'Next.' });
  await app.sleep(2);
  // TODO live: where the shown template's name is written on the page
  const chosen = (await page.locator('xpath=//*[contains(@class,"template") and (self::h4 or self::h5 or self::span or self::label)][normalize-space()]').first().innerText().catch(() => '')).trim();
  await app.note(`Template shown: ${chosen || '(name not read)'}`);
  // 3. Set As Default
  await app.click('#defaultTemplateBtn', { note: 'Set As Default' });
  await app.assertText('Set Successfully');
  // 4. Create Invoice, save a bill, Select Format
  await app.click('xpath=//button[contains(normalize-space(.),"Create Invoice")]', { note: 'Create Invoice' });
  await app.sleep(3);
  await tpl.chemistBill(app, tpl.PARTY);
  const got = await tpl.selectedFormat(page);
  await app.screenshot('FE_IT_006');
  expect(got, 'the chosen template is preselected for the first bill').toBe(chosen);
  await tpl.leavePrint(app);
});
