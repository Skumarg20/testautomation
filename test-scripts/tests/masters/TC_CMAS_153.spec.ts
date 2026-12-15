// TC_CMAS_153: Item discount set in the item master is used in the sale bill
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, calculation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Item -> QA_ item -> Edit -> Advanced Info -> Discount -> item discount 5% -> Update; Sale > Bill with that item
//   - KB: careportal:296914
// Expected:
//   - Bill line discount 5%
// Destructive: yes
// spec-hash: 7d4475d347f1477d
import { test, expect } from '../../lib/fixtures';

test('Item discount set in the item master is used in the sale bill → in QA GST Billing General → pick QA_Item_GST12 → save → Bill line discount 5%', { tag: ['@TC_CMAS_153', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_153', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  // (YAML value, not used by click: Focus the row)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.assertValue('#txtProduct', 'QA_Item_GST12');
  // (YAML value, not used by click: Tick Advance Info)
  await app.click('#moreInfo:not(:checked)', { optional: true });
  await app.sleep(1);
  await app.select('#ddldiscount', 'Applicable');
  await app.click('#txtitemdiscount1');
  await app.press('Control+a');
  // Item Disc% 5
  await app.fill('#txtitemdiscount1', '5');
  await app.press('Tab');
  // Update
  await app.press('F10');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  // (YAML value, not used by click: Party QA_Party_Debtor)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  // (YAML value, not used by assert_visible: Item is the first row)
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // Take the batch / MRP lot if that window opened
  await app.press('Enter', { optional: true, note: 'Take the batch / MRP lot if that window opened' });
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // (YAML value, not used by assert_visible: Disc % = 5)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1"][contains(normalize-space(.),"5.0")]');
  await app.screenshot('TC_CMAS_153');
  await app.cleanup(async () => {
    // Leave the bill unsaved
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
    await app.press('F3');
    await app.waitText('Modify Item');
    await app.click('#txtitemdiscount1');
    await app.press('Control+a');
    // Put Item Disc back to 0
    await app.fill('#txtitemdiscount1', '0');
    await app.press('F10');
    await app.sleep(3);
    await app.press('Alt+h');
  });
});
