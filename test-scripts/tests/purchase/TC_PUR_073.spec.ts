// TC_PUR_073: Invoice date earlier than entry date, in a previous FY, or future
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-09 (D6)
// Expected:
//   - UNVERIFIED (D6)
// Destructive: yes
// spec-hash: 78f46b90de764dd1
import { test, expect } from '../../lib/fixtures';

test('Invoice date earlier than entry date, in a previous FY, or future → in QA GST Computer Hardware → set Purchase Future Date Billing = No → UNVERIFIED (D6)', { tag: ['@TC_PUR_073', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_073', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Precondition: future entry date not allowed
  await app.setSetting('Purchase Future Date Billing = No');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Entry Date = today
  await app.assertValue('input[id^="txtbillDate"]', '{today}');
  // Invoice Date = today
  await app.assertValue('input[id^="txtisInvoiceDate"]', '{today}');
  // Invoice No.
  await app.fill('[formcontrolname="entryNo"]', 'QA73{now}');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: 'input[id^="txtisInvoiceDate"]' });
  // Invoice Date yesterday
  await app.fill('input[id^="txtisInvoiceDate"]', '{today-1}');
  await app.press('Enter', { target: 'input[id^="txtisInvoiceDate"]' });
  await app.sleep(2);
  // Yesterday accepted
  await app.assertNoText('Invoice Date should be less');
  await app.click('input[id^="txtisInvoiceDate"]');
  await app.press('Control+a', { target: 'input[id^="txtisInvoiceDate"]' });
  // Invoice Date tomorrow
  await app.fill('input[id^="txtisInvoiceDate"]', '{today+1}');
  await app.press('Enter', { target: 'input[id^="txtisInvoiceDate"]' });
  // Warning for invoice date after entry date
  await app.waitText('Invoice Date should be less or equal to Bill Date');
  await app.screenshot('TC_PUR_073_inv');
  await app.sleep(2);
  await app.click('input[id^="txtisInvoiceDate"]');
  await app.press('Control+a', { target: 'input[id^="txtisInvoiceDate"]' });
  // Invoice Date in previous FY
  await app.fill('input[id^="txtisInvoiceDate"]', '15-03-2026', { fixedDate: true });
  await app.press('Enter', { target: 'input[id^="txtisInvoiceDate"]' });
  await app.sleep(2);
  // No crash; bill still open
  await app.assertVisible('input[id^="txtisInvoiceDate"]');
  await app.screenshot('TC_PUR_073_prevfy');
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Entry Date tomorrow
  await app.fill('input[id^="txtbillDate"]', '{today+1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  // Future entry date refused
  await app.waitText('Future Date Billing Not Allowed');
  await app.sleep(2);
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Entry Date outside the FY
  await app.fill('input[id^="txtbillDate"]', '01-01-2000', { fixedDate: true });
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  // Financial-year confirmation
  await app.waitText('Are You Sure you want Working In Current');
  await app.screenshot('TC_PUR_073_fy');
  // Do not switch year
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
