// TC_GRBI_019: Duplicate supplier Invoice No. is refused on Kirana purchase bill (max 16 chars)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: a saved purchase bill from supplier S1 with Invoice No. 'INV-1001'
//   - Manual steps: Purchase > Bill -> Create -> party S1 -> Invoice No. 'INV-1001' -> add item -> F10; also try a 17-character invoice no.
//   - KB: Purchase_Bill_1.0.0.xls#1 (Invoice No. C, length 16, Duplicate not allowed), #2 (Invoice Number cannot be duplicate)
//   - Open question: exact duplicate message text. Re-check 2026-11-17: code docs say new purchase bills are checked for duplicates per party with checkBillNo (17-purchase-sale-entry-reference.md); support:MB-32579 asks for the alert when the bill no. is entered instead of at save; no message text found.
// Expected:
//   - Save is refused for the duplicate invoice number; the field takes at most 16 characters
// Destructive: yes
// spec-hash: 5ae8f88484750cc1
import { test, expect } from '../../lib/fixtures';

test('Duplicate supplier Invoice No. is refused on Kirana purchase bill (max 16 chars) → in QA GST Grocery → save → Save is refused for the duplicate invoice number; the field takes at…', { tag: ['@TC_GRBI_019', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_019', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no. (unique per run, stands in for INV-1001)
  await app.fill('[formcontrolname="entryNo"]', 'QA19{now}');
  // Remember the supplier invoice no.
  await app.readValue('[formcontrolname="entryNo"]', 'pinv');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Type QA_Item_GST12
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free 0
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 80
  await app.fill('#txt-salePurchaseRate-0', '80', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the purchase
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Amount to New Ref -> Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (New Ref): Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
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
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Same supplier, same Invoice No.
  await app.fill('[formcontrolname="entryNo"]', '{ctx.pinv}');
  await app.press('Enter', { target: '[formcontrolname="entryNo"]' });
  // Duplicate refused: '<no.>Already Exists ForPurchaseBill'
  await app.waitText('Already Exists');
  await app.assertText('{ctx.pinv}Already Exists ForPurchaseBill');
  await app.screenshot('TC_GRBI_019_dup');
  // Cursor stays on Invoice No.
  await app.assertVisible('[formcontrolname="entryNo"]:focus');
  await app.sleep(1);
  await app.click('[formcontrolname="entryNo"]');
  await app.press('Control+a', { target: '[formcontrolname="entryNo"]' });
  await app.press('Delete', { target: '[formcontrolname="entryNo"]' });
  // Type 17 characters
  await app.press('A');
  await app.press('B');
  await app.press('C');
  await app.press('D');
  await app.press('E');
  await app.press('F');
  await app.press('G');
  await app.press('H');
  await app.press('I');
  await app.press('J');
  await app.press('1');
  await app.press('2');
  await app.press('3');
  await app.press('4');
  await app.press('5');
  await app.press('6');
  await app.press('7');
  await app.sleep(1);
  // Invoice No. keeps at most 16 characters
  await app.assertValue('[formcontrolname="entryNo"]', 'ABCDEFGHIJ123456');
  await app.screenshot('TC_GRBI_019_len');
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
