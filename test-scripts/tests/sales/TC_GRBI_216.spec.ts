// TC_GRBI_216: Convert Counter Sale customer 2 to a Sale Bill on the Cash ledger
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, counter-sale, conversion, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: counter sale lines for customers 1 and 2
//   - Manual steps: Counter Sale -> Convert to Bill -> Bill Conversion: customer id 2 -> Save (F10) -> Sale Bill opens -> Enter -> select Cash -> Save
//   - KB: careportal:297032#2 (Case 1: convert selected transaction), pos-counter-sale.md 7.2 (BillConvertion filters lines with Customer == fromCustId and hands over to convertToSaleBill)
// Expected:
//   - The Sale Bill window opens with only customer 2's items and quantities
//   - After save, customer 2's lines are no longer pending in Counter Sale; customer 1's lines stay
// Destructive: yes
// spec-hash: 100ee733964c765b
import { test, expect } from '../../lib/fixtures';

test('Convert Counter Sale customer 2 to a Sale Bill on the Cash ledger → in QA Grocery → set Counter Sale = Yes → save → The Sale Bill window opens with only customer 2\'s items and quantities', { tag: ['@TC_GRBI_216', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_216', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Counter Sale = Yes'] });
  // Precondition: Counter Sale = Yes
  await app.ensureSetting('Counter Sale = Yes', { optionalEnv: true });
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  await app.click('#txt-Customer-0', { optional: true });
  await app.press('Control+a');
  // Customer 2
  await app.fill('#txt-Customer-0', '2');
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 qty 1
  await app.press('Enter');
  await app.sleep(3);
  // Accept a lot window if one opens
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  // Line stored
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]');
  // Leave the empty next line
  await app.press('Escape');
  // Stay in Counter Sale
  await app.clickText('No', { optional: true, insideModal: true });
  await app.sleep(1);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  await app.fill('#fromCustId', '2', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(4);
  // Supermarket asks the party
  await app.waitText('Select Party', { optional: true });
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { optional: true, insideModal: true });
  await app.sleep(2);
  // Cash ledger
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][starts-with(normalize-space(),"Cash")]', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true });
  await app.sleep(3);
  // Customer 2 item loaded
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_GRBI_216_bill');
  // Save the bill
  await app.press('F10');
  // Mode of Payment, if asked
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // Saved
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Customer 2 lines no longer pending
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Customer" and normalize-space()="2"]][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]');
  await app.screenshot('TC_GRBI_216_after');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
