// TC_CSAL_037: Item Discount 2 column appears only when 'Item Discount2' is ticked
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, discount, passed
// Preconditions:
//   - Settings: Control Room > Ask Bill Discount & Item Discount on Sale Billing > Configure > Item Discount2 tick / untick
//   - KB: careportal:309080, careportal:308988
//   - Setting: Sale Bill Setting > Ask Bill Discount & Item Discount on Billing > Configure > Item Discount2 (Sale) (#ItemDiscountDropdownSale), unticked before; the steps tick it and untick it again
// Expected:
//   - Ticked: Disc 2 column visible in the sale grid; unticked: hidden
// Destructive: yes
// spec-hash: 60def3f6bdfb969c
import { test, expect } from '../../lib/fixtures';

test('Item Discount 2 column appears only when \'Item Discount2\' is ticked → in QA Billing General → save → Ticked: Disc 2 column visible in the sale grid; unticked: hidden', { tag: ['@TC_CSAL_037', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_037', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Item Discount2 unticked: no Disc 2 column
  await app.assertNotVisible('xpath=//div[@role="columnheader" or contains(@class,"ag-header-cell")]//*[normalize-space(text())="Disc 2.%"]');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Item Discount2 (Sale) is unticked
  await app.assertVisible('#ItemDiscountDropdownSale:not(:checked)');
  // Tick Item Discount2 (Sale)
  await app.click('#ItemDiscountDropdownSale', { insideModal: true });
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  // Ticked: Disc 2.% column shown
  await app.assertVisible('xpath=//div[@role="columnheader" or contains(@class,"ag-header-cell")]//*[normalize-space(text())="Disc 2.%"]');
  await app.screenshot('TC_CSAL_037');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  await app.assertVisible('#ItemDiscountDropdownSale:checked');
  // Untick Item Discount2 again (restore)
  await app.click('#ItemDiscountDropdownSale', { insideModal: true });
  await app.press('F10');
  await app.sleep(3);
  await app.press('Escape');
  await app.sleep(3);
  // Unticked: column hidden again
  await app.assertNotVisible('xpath=//div[@role="columnheader" or contains(@class,"ag-header-cell")]//*[normalize-space(text())="Disc 2.%"]');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
