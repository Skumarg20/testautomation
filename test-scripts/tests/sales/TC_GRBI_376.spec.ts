// TC_GRBI_376: Free cell accepts decimals (0.5) when Free Quantity Required in Decimal = Always
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Free Quantity Required in Decimal (CR 192) = Always; then change to the other option
//   - Manual steps: Sale bill -> loose item 'Sugar (loose) kg' qty 2 -> Free 0.5
//   - Open question: meaning of values 2/3 of CR 192 is unresolved in the KB. Re-check 2026-11-17: no KB source; live Billing crawl Free Quantity Required in Decimal (select#ddl3020) = Always; jira:MBC-7379 (Done) only checks decimal free per setting.
//   - KB: business-config-integration.md CFG-02 (free numeric editor, max length 8, when Free Qty in Decimal != '1'; template.sale.decimalformat.ts:119, template.pos.decimalformat.ts:84)
// Expected:
//   - Always: 0.5 is accepted
//   - Other value: the Free cell becomes a numeric (integer) editor of max 8 characters
// Destructive: yes
// spec-hash: 854aef193135ff36
import { test, expect } from '../../lib/fixtures';

test('Free cell accepts decimals (0.5) when Free Quantity Required in Decimal = Always → in QA Billing General → pick QA_Item_GST12 → Always: 0.5 is accepted', { tag: ['@TC_GRBI_376', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_376', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Free Quantity Required in Decimal = Always'] });
  // Precondition: Free Quantity Required in Decimal = Always
  await app.ensureSetting('Free Quantity Required in Decimal = Always', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Decimal = Always
  await app.select('#freeQuantityRequiredinDecimal', 'Always');
  await app.sleep(2);
  await app.assertValue('#freeQuantityRequiredinDecimal', 'Always');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  // Qty 2
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free column asked after Qty
  await app.assertVisible('#txt-free-0:focus');
  // Free 0.5
  await app.fill('#txt-free-0', '0.5');
  await app.press('Enter');
  await app.sleep(2);
  // Net Scheme Allowed? Yes (if asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Always: Free accepts 0.5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"0.50")]');
  await app.screenshot('TC_GRBI_376_always');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Decimal = If In Master
  await app.select('#freeQuantityRequiredinDecimal', 'If In Master');
  await app.sleep(2);
  await app.assertValue('#freeQuantityRequiredinDecimal', 'If In Master');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  // Qty 2
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-free-0:focus');
  await app.press('0', { target: '#txt-free-0' });
  await app.press('.', { target: '#txt-free-0' });
  await app.press('5', { target: '#txt-free-0' });
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(1);
  // Other value: Free is not kept as 0.50 ('.' not accepted for a non-decimal item)
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"0.50")]');
  await app.screenshot('TC_GRBI_376_other');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Put Free Quantity Required in Decimal back to Always
  await app.select('#freeQuantityRequiredinDecimal', 'Always');
  await app.sleep(2);
  await app.assertValue('#freeQuantityRequiredinDecimal', 'Always');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale back to No
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
});
