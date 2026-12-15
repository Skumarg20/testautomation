// TC_CSAL_038: Bill Discount field disappears when 'Bill Discount' is unticked
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, discount, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Ask Bill Discount & Item Discount on Billing > Configure > untick Bill Discount, then tick it
//   - KB: careportal:296579, careportal:303321 (Order), careportal:303317 (Challan)
//   - Configure card 'Ask Bill Discount & Item Discount on Billing' > Bill Discount (Sale): unticked then ticked again in the steps (QA Grocery default ticked)
// Expected:
//   - Unticked: Tab does not stop on a bill discount field; ticked: bill discount % field is offered after Tab
//   - Same behaviour in Sale Order and Sale Challan
// Destructive: yes
// spec-hash: 5d055c79bd64b2fd
import { test, expect } from '../../lib/fixtures';

test('Bill Discount field disappears when \'Bill Discount\' is unticked → in QA Grocery → save → Unticked: Tab does not stop on a bill discount field; ticked: bill di…', { tag: ['@TC_CSAL_038', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_038', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Bill Discount ticked (default): bill discount % box shown
  await app.assertVisible('[formcontrolname="billDiscountInPercent"]');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Untick Bill Discount (Sale)
  await app.click('#billDiscountSale', { insideModal: true });
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  // Unticked: no bill discount box
  await app.assertNotVisible('[formcontrolname="billDiscountInPercent"]');
  await app.screenshot('TC_CSAL_038_off');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Tick Bill Discount (Sale) again
  await app.click('#billDiscountSale', { insideModal: true });
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  // Ticked: bill discount box is back
  await app.assertVisible('[formcontrolname="billDiscountInPercent"]');
  await app.screenshot('TC_CSAL_038_on');
  // Leave the empty bill
  await app.press('Alt+h');
  await app.sleep(2);
});
