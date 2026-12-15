// TC_GRBI_053: Changing Default Billing Rate to Purchase Rate makes the cash sale bill pick the purchase rate
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, settings, price-level, passed
// Preconditions:
//   - Settings: CR 4113 = Purchase Rate (4)
//   - Data: item M.R.P 50.00, P.Rate 40.00, Rate-A 45.00
//   - Manual steps: Sale > Bill -> Cash -> item -> Qty 1
//   - KB: lookup type 1085 DefaultBillingRate (4 = Purchase Rate); Pos.businesslogic.ts:2135-2138
//   - Setting: Control Room > Default Billing Rate (CR 4113) = Purchase Rate; the steps set it and put it back to A-Rate (as found)
//   - Data used: QA_Item_GST12 (P.Rate 80, M.R.P 120, Rate-A 100) instead of P.Rate 40 / M.R.P 50 / Rate-A 45; party Cash Account; bill closed without saving
// Expected:
//   - Rate = 40.00
// Destructive: yes
// spec-hash: 8a5c9fe6e1c6a002
import { test, expect } from '../../lib/fixtures';

test('Changing Default Billing Rate to Purchase Rate makes the cash sale bill pick th… → in QA Billing General → set Default Billing Rate = Purchase Rate → set Default Billing Rate = A-Rate → Rate = 40.00', { tag: ['@TC_GRBI_053', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_053', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['CR 4113 = Purchase Rate', 'Default Billing Rate = Purchase Rate'] });
  // Precondition: CR 4113 = Purchase Rate
  await app.ensureSetting('CR 4113 = Purchase Rate', { optionalEnv: true });
  // Precondition: Default Billing Rate = Purchase Rate
  await app.ensureSetting('Default Billing Rate = Purchase Rate', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room > Default Billing Rate (CR 4113) = Purchase Rate
  await app.setSetting('Default Billing Rate = Purchase Rate');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Cash party
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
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
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate = Purchase Rate of QA_Item_GST12 (80; M.R.P 120, Rate-A 100)
  await app.assertValue('#txt-salePurchaseRate-0', '80');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // App shows the loss 'Details' popup (rate = cost 80)
  await app.waitText('Loss Amt.');
  // Details popup: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Row rate 80.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"80.00")]');
  // Invoice Value 80.00
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Invoice Value")][contains(normalize-space(),"80.00")]');
  await app.screenshot('TC_GRBI_053');
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put Default Billing Rate back to A-Rate (as found)
    await app.setSetting('Default Billing Rate = A-Rate');
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
