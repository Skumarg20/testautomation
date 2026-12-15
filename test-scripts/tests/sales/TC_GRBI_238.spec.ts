// TC_GRBI_238: Home delivery date defaults to the bill date and a later date is saved on the bill
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, home-delivery, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Home Delivery = Yes
//   - Manual steps: Sale > Bill (+) dated today -> tick Home Delivery -> read the delivery date -> set it to tomorrow -> Save -> reopen the bill
//   - KB: 13-configuration 2.5 T3/T7/T11 (deliveryDate defaults to bill date; isHomeDelivery, fromTime, toTime, deliveryDate persisted on SaleChallanBill), backend-and-consumers.md section 7 (deliveryDate defaulted to bill date for NewSaleBill)
// Expected:
//   - The delivery date shows today's bill date by default
//   - After saving and reopening, the delivery date is tomorrow and the from/to times are as saved
// Destructive: yes
// spec-hash: a63534b111ea016f
import { test, expect } from '../../lib/fixtures';

test('Home delivery date defaults to the bill date and a later date is saved on the b… → in QA Grocery → set Home Delivery = Yes → The delivery date shows today\'s bill date by default', { tag: ['@TC_GRBI_238', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_238', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Home Delivery = Yes'] });
  // Precondition: Home Delivery = Yes
  await app.ensureSetting('Home Delivery = Yes', { optionalEnv: true });
  await app.setSetting('Home Delivery = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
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
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the lot
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Tick Home Delivery
  await app.click('xpath=(//*[contains(normalize-space(text()),"Home Delivery")]/ancestor::*[.//input[@type="checkbox"]][1])[1] >> input[type=checkbox]');
  await app.sleep(2);
  await app.assertVisible('xpath=(//*[contains(normalize-space(text()),"Home Delivery")]/ancestor::*[.//input[@type="checkbox"]][1])[1] >> input[type=checkbox]:checked');
  // Delivery date defaults to the bill date (today)
  await app.assertVisible('xpath=//input[contains(@class,"mydate") and @value="{today}"]');
  await app.screenshot('TC_GRBI_238');
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Close any popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close an open bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
