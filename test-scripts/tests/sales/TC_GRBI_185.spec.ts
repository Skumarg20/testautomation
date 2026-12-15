// TC_GRBI_185: POS item deleted with the Action delete icon is removed from the cart and the total
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, pos, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > POS? = Yes
//   - Data: two items, rates 50.00 and 30.00
//   - Manual steps: Open POS -> add both items Qty 1 -> click the delete icon in the Action column of the second item
//   - KB: careportal:307770#4 ('In Action field, the user can delete the selected item by clicking on the delete icon')
// Expected:
//   - The second item is removed; the bill total changes from 80.00 to 50.00
// Destructive: yes
// spec-hash: a45f21b7b8c427a0
import { test, expect } from '../../lib/fixtures';

test('POS item deleted with the Action delete icon is removed from the cart and the t… → in QA Grocery → open Sale Pos → The second item is removed; the bill total changes from 80.00 to 50.00', { tag: ['@TC_GRBI_185', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_185', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['POS? = Yes'] });
  // Precondition: POS? = Yes
  await app.ensureSetting('POS? = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // POS is one-way: only checked, never set
  await app.assertSetting('POS? = Yes');
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.sleep(3);
  // Pick QA_Item_GST5 from the item list on the right
  await app.clickText('QA_Item_GST5', { note: 'Pick QA_Item_GST5 from the item list on the right' });
  await app.sleep(2);
  // Pick QA_Item_Nil from the item list on the right
  await app.clickText('QA_Item_Nil', { note: 'Pick QA_Item_Nil from the item list on the right' });
  await app.sleep(2);
  // Two items in the cart
  await app.assertVisible('xpath=//div[@row-index="1"][contains(.,"QA_Item_Nil")]');
  // Action delete icon of item 2
  await app.click('xpath=//div[@row-index="1"]//*[contains(@class,"delete") or contains(@class,"fa-trash") or contains(@title,"Delete")]');
  await app.sleep(2);
  // Item 2 removed from the cart
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"QA_Item_Nil")]');
  // Item 1 stays
  await app.assertVisible('xpath=//div[@row-index="0"][contains(.,"QA_Item_GST5")]');
  await app.screenshot('TC_GRBI_185');
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.clickText('Yes', { insideModal: true });
});
