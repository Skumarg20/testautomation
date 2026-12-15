// TC_CSAL_028: Esc in the sale bill leaves the screen to the dashboard
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, app_defect
// Preconditions:
//   - Manual steps: Sale > Bill > Create -> party -> one item -> Esc (no popup open)
//   - KB: aggrid/keyboard-navigation.md NAV-10 (Esc navigates to /dashboard); Kirana Sale_Bill_1.0.0.xls#4.3, jira:MBC-6471/MBC-6480 (re-checked)
//   - Open question: re-checked KB - design doc Sale_Bill_1.0.0.xls#4.3 only says 'Sale Bill will be Closed on Press of ESC key or click on Close Button'; jira:MBC-6471/6480 fixed Esc not working. No rule found for a confirmation on an unsaved bill.
// Expected:
//   - Esc with a popup open closes only the popup
//   - Esc on the bill (no popup) closes the sale bill to the dashboard (an unsaved bill first asks Are you sure you want to exit this voucher without saving?)
// Known issue: yes
// spec-hash: df89c160f9aff579
import { test, expect } from '../../lib/fixtures';

test('Esc in the sale bill leaves the screen to the dashboard → in QA Computer Hardware → pick QA_Party_Debtor → pick QA_Item_GST5 → Esc with a popup open closes only the popup', { tag: ['@TC_CSAL_028', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_028', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens the item list (a popup)
  await app.press('Q', { note: 'Typing opens the item list (a popup)' });
  await app.sleep(2);
  // Item list popup is open
  await app.assertVisible('input#searchItems');
  // Esc with a popup open
  await app.press('Escape');
  await app.sleep(2);
  // Only the popup closes
  await app.assertNotVisible('input#searchItems');
  // The bill is still open
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Type QA_Item_GST5 (the item list opens and filters as you type)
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
  await app.press('5');
  await app.sleep(2);
  // Click QA_Item_GST5 in the item list
  await app.clickText('QA_Item_GST5', { insideModal: true });
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  // QA_Item_GST5 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // One item on the bill
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.000")]');
  // Esc with no popup open
  await app.press('Escape');
  // Unsaved bill: the app asks first
  await app.waitText('exit this voucher without saving');
  await app.screenshot('TC_CSAL_028');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Back on the dashboard
  await app.waitText('Net Sale');
  // Sale bill closed
  await app.assertNotVisible('[formcontrolname="ledgerName"]');
});
