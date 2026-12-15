// FE_IT_051: Print a saved purchase return with a picked format   (P3, Functional)
// Expected: Print window with Select Format list and Preview / Print / Whatsapp.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA Mobile Trade (TC_PUR_038, passed live); the newest purchase return (none created). Side-menu steps of TC_PUR_038.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

test('Purchase return print window → Purchase > Return list → newest return → Enter → Print → Select Format list, pick a format → Preview, Print, Whatsapp → close',
  { tag: ['@FE_IT_051', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_051', createsData: false });
  const page = app.page;
  await id.enterCompany(app, 'QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.click('xpath=//li[contains(@class,"grandParent")][.//a[@title="Return" and starts-with(@id,"menu-2-")]]/a[contains(@class,"dropdown-toggle")]', { note: 'Side menu: Sale group' });
  await app.sleep(1);
  await app.click('xpath=//li[contains(@class,"grandParent")][.//a[@title="Return" and starts-with(@id,"menu-3-")]]/a[contains(@class,"dropdown-toggle")]', { note: 'Side menu: Purchase group' });
  await app.sleep(1);
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-3-")]', { note: 'Purchase > Return list' });
  await app.waitText('Purchase Return');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row" and @row-index="0"]', { note: 'Newest return' });
  await app.press('Enter', { note: 'Open the return' });
  await app.waitText('Modify');
  await app.sleep(2);
  await app.click('xpath=//button[starts-with(@id,"print") and contains(normalize-space(),"Print")]', { note: 'P Print' });
  await app.waitText('Select Format');
  const formats = await id.printFormats(page);
  expect(formats.length, 'Select Format list').toBeGreaterThan(0);
  await page.locator('ngb-modal-window select#format').selectOption({ label: formats[formats.length - 1] });
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Preview")]');
  await app.assertVisible('xpath=//ngb-modal-window//button[@id="btn-Print"]');
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Whatsapp")]');
  await app.screenshot('FE_IT_051');
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Close"]', { insideModal: true });
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
});
