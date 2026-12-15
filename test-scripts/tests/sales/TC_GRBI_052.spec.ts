// TC_GRBI_052: Billing [General]: cash sale bill picks Rate-A (Default Billing Rate = A-Rate)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:billing, price-level, passed
// Preconditions:
//   - Settings: CR 4113 = A-Rate (billing default)
//   - Data: item M.R.P 50.00, Rate-A 45.00
//   - Manual steps: Sale > Bill -> party = Cash -> item -> Qty 2
//   - KB: registry 4113 (3 = ^^^^^^5); lookup 1085/5 A-Rate; Pos.businesslogic.ts:2125-2146
//   - Setting: Sale Bill Setting > Advance Setting > Default Billing Rate (#DefaultBillingRate) = A-Rate (as found; the steps select it)
//   - Data used: QA_Item_GST12 (M.R.P 120, Rate-A 100, P.Rate 80) instead of M.R.P 50 / Rate-A 45
// Expected:
//   - Cash Account bill: QA_Item_GST12 qty 2 picks Rate-A 100, Invoice Value 200.00
// spec-hash: 8d34fd34807d92ca
import { test, expect } from '../../lib/fixtures';

test('Billing [General]: cash sale bill picks Rate-A (Default Billing Rate = A-Rate) → in QA Billing General → pick QA_Item_GST12 → Cash Account bill: QA_Item_GST12 qty 2 picks Rate-A 100, Invoice Valu…', { tag: ['@TC_GRBI_052', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_052', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['CR 4113 = A-Rate', 'Default Billing Rate = A-Rate'] });
  // Precondition: CR 4113 = A-Rate
  await app.ensureSetting('CR 4113 = A-Rate', { optionalEnv: true });
  // Precondition: Default Billing Rate = A-Rate
  await app.ensureSetting('Default Billing Rate = A-Rate', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (party Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  await app.sleep(1.5);
  // Default Billing Rate = A-Rate
  await app.select('#DefaultBillingRate', 'A-Rate');
  await app.sleep(1);
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(3);
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate picked = 100
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Invoice Value 200.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"200.00")]');
  await app.screenshot('TC_GRBI_052');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
