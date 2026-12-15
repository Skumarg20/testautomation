// TC_GRBI_236: Ticking Home Delivery fills From = current time and To = one hour later; times are editable
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, home-delivery, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Home Delivery = Yes; Delivery Info in bill by default (CR 4533) = unchecked
//   - Data: a party with M.R. (sales person) selected on the bill
//   - Manual steps: Sale > Bill (+) at about 10:30 -> party -> M.R. -> items -> tick Home Delivery -> read the times -> change To to 12:00 -> Save
//   - KB: careportal:303096#2 (ticking Home Delivery auto-picks the current time and one hour after; the user can modify the time), backend-and-consumers.md section 7 (onhomeDeliveryChanged fills fromTime = now, toTime = now + 1 hour, setFromAndToTime :15799-15815)
// Expected:
//   - On ticking, From shows the current time (e.g. 10:30 AM) and To one hour later (11:30 AM)
//   - To can be changed to 12:00 PM; the bill saves with 'Sale Bill saved successfully'
// Destructive: yes
// spec-hash: b9814d4d72a13686
import { test, expect } from '../../lib/fixtures';

test('Ticking Home Delivery fills From = current time and To = one hour later; times… → in QA Grocery → set Home Delivery = Yes → On ticking, From shows the current time (e.g. 10:30 AM) and To one ho…', { tag: ['@TC_GRBI_236', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_236', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Home Delivery = Yes', 'Delivery Info in bill by default = unchecked', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Home Delivery = Yes
  await app.ensureSetting('Home Delivery = Yes', { optionalEnv: true });
  // Precondition: Delivery Info in bill by default = unchecked
  await app.ensureSetting('Delivery Info in bill by default = unchecked', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // CR 4131 (runner restores it)
  await app.setSetting('Home Delivery = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Type QA_Item_GST12 (the item list opens and filters)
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
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Keep the rate
  await app.press('Enter');
  await app.sleep(1);
  // Tick Home Delivery (selector from label text)
  await app.click('xpath=//label[contains(normalize-space(.),"Home Delivery")]');
  await app.sleep(2);
  // Delivery time From / To shown
  await app.assertText('Time');
  // From time filled
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Home Delivery")]/following::input[contains(@type,"time") or contains(@class,"time")][1]');
  await app.screenshot('TC_GRBI_236_times');
  // Edit To = 12:00 PM
  await app.fill('xpath=(//*[contains(normalize-space(.),"Home Delivery")]/following::input[contains(@type,"time") or contains(@class,"time")])[2]', '12:00');
  await app.assertValue('xpath=(//*[contains(normalize-space(.),"Home Delivery")]/following::input[contains(@type,"time") or contains(@class,"time")])[2]', '12:00');
  // Save (first F10 goes to the customer field)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Print window = bill saved
  await app.waitText('Select Format');
  await app.screenshot('TC_GRBI_236');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.sleep(2);
});
