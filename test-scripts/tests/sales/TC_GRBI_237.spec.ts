// TC_GRBI_237: Delivery Info in bill by default = Checked pre-ticks Home Delivery on every new sale bill
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, home-delivery, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Home Delivery = Yes > Delivery Info in bill by default (CR 4533, child of 4131) = Checked (stored default ^^^^^^1), then unchecked
//   - Manual steps: Sale > Bill (+) -> look at the Home Delivery checkbox; change 4533 and open a new bill again
//   - KB: registry setting 4533 (default ^^^^^^1 for all business types, parent 4131; lookup 1325 DeliveryInfoBill 1 = Checked), 13-configuration 2.5 T1 (default true when 4533 ActionData[6] == '1', setHomeDeliveryFromControlRoom S:21250-21262)
// Expected:
//   - With Checked the new bill opens with Home Delivery ticked
//   - With unchecked the new bill opens with Home Delivery unticked
// Destructive: yes
// spec-hash: 2f4a72a18c873f74
import { test, expect } from '../../lib/fixtures';

test('Delivery Info in bill by default = Checked pre-ticks Home Delivery on every new… → in QA Grocery → set Home Delivery = Yes → With Checked the new bill opens with Home Delivery ticked', { tag: ['@TC_GRBI_237', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_237', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Home Delivery = Yes', 'child of 4131) = Checked'] });
  // Precondition: Home Delivery = Yes
  await app.ensureSetting('Home Delivery = Yes', { optionalEnv: true });
  // Precondition: child of 4131) = Checked
  await app.ensureSetting('child of 4131) = Checked', { optionalEnv: true });
  await app.setSetting('Home Delivery = Yes');
  await app.setSetting('Delivery Info in bill by default = Checked');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Home Delivery pre-ticked
  await app.assertVisible('xpath=(//*[contains(normalize-space(text()),"Home Delivery")]/ancestor::*[.//input[@type="checkbox"]][1])[1] >> input[type=checkbox]:checked');
  await app.screenshot('TC_GRBI_237_checked');
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.setSetting('Delivery Info in bill by default = UnChecked');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Home Delivery box shown
  await app.assertVisible('xpath=(//*[contains(normalize-space(text()),"Home Delivery")]/ancestor::*[.//input[@type="checkbox"]][1])[1] >> input[type=checkbox]');
  // Home Delivery not ticked
  await app.assertNotVisible('xpath=(//*[contains(normalize-space(text()),"Home Delivery")]/ancestor::*[.//input[@type="checkbox"]][1])[1] >> input[type=checkbox]:checked');
  await app.screenshot('TC_GRBI_237_unchecked');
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
