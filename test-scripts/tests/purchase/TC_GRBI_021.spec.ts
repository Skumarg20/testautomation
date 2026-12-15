// TC_GRBI_021: Bill Date outside the company financial year shows an alert
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> type a Bill Date in the previous financial year; then a date that differs from today
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Accept date between current financial year; alert if invalid; 'Date not matched with your Computer Date')
//   - Open question: is 'Date not matched with your Computer Date' a blocking alert or only a warning? Re-check 2026-11-17: no KB source beyond the Kirana field structure documents.
// Expected:
//   - Date outside the financial year is not accepted (alert)
//   - Date different from the computer date shows 'Date not matched with your Computer Date'
// Destructive: yes
// spec-hash: 79526cbdcfaafa61
import { test, expect } from '../../lib/fixtures';

test('Bill Date outside the company financial year shows an alert → in QA GST Grocery → pick QA_Supplier → Date outside the financial year is not accepted (alert)', { tag: ['@TC_GRBI_021', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_021', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Supplier invoice no.
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA-G21-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date
  await app.press('Enter');
  await app.sleep(1.5);
  // Close a pending order/challan window if one opens
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Entry Date
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Date in the previous financial year
  await app.fill('input[id^="txtbillDate"]', '{today-300}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  // Date outside the financial year not accepted: cursor stays on Entry Date
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  await app.screenshot('TC_GRBI_021_fy');
  // Close the alert if one shows
  await app.click('#btnOk', { optional: true, insideModal: true });
  // Entry Date
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Yesterday
  await app.fill('input[id^="txtbillDate"]', '{today-1}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  // Message for a date other than today
  await app.waitText('Date not matched with your Computer Date');
  await app.click('#btnOk', { optional: true, insideModal: true });
  // Entry Date
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  // Today
  await app.fill('input[id^="txtbillDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(2);
  // Today accepted
  await app.assertValue('input[id^="txtbillDate"]', '{today}');
  await app.assertNoText('Date not matched with your Computer Date');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
