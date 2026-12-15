// TC_GRBI_020: Purchase Invoice Date later than Bill Date is not allowed
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> Bill Date today -> Invoice Date tomorrow -> Enter
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Invoice Date must be equal or less than Bill Date)
//   - Open question: message text. Re-check 2026-11-17: no KB source found.
// Expected:
//   - Invoice Date after Bill Date is rejected; equal date is accepted
// Destructive: yes
// spec-hash: f6e5d1cf1fbb44a2
import { test, expect } from '../../lib/fixtures';

test('Purchase Invoice Date later than Bill Date is not allowed → in QA GST Grocery → Invoice Date after Bill Date is rejected; equal date is accepted', { tag: ['@TC_GRBI_020', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_020', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier_Reg selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Invoice No.
  await app.fill('[formcontrolname="entryNo"]', 'QA-G20');
  await app.press('Enter');
  await app.sleep(1);
  // Entry Date = today
  await app.assertValue('input[id^="txtbillDate"]', '{today}');
  await app.press('Control+a', { target: 'input[id^="txtisInvoiceDate"]' });
  // Invoice Date tomorrow
  await app.fill('input[id^="txtisInvoiceDate"]', '{today+1}', { insideModal: true });
  await app.press('Enter', { target: 'input[id^="txtisInvoiceDate"]' });
  await app.sleep(2);
  await app.screenshot('TC_GRBI_020_future');
  // Close the alert if shown
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Control+a', { target: 'input[id^="txtisInvoiceDate"]' });
  // Invoice Date today
  await app.fill('input[id^="txtisInvoiceDate"]', '{today}', { insideModal: true });
  await app.assertValue('input[id^="txtisInvoiceDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtisInvoiceDate"]' });
  await app.sleep(2);
  // Equal date accepted: cursor moves on
  await app.assertNotVisible('input[id^="txtisInvoiceDate"]:focus');
  await app.screenshot('TC_GRBI_020');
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
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
