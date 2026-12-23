// TC_GRBI_047: Zero sale rate asks 'Do you want to continue with 0 Rate?' on Enter
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, negative, passed
// Preconditions:
//   - Data: item with Rate-A 0 and M.R.P 0
//   - Manual steps: Sale > Bill -> item -> Qty 1 -> Rate 0 -> Enter
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Rate: picked rate 0 -> cursor waits on Rate; entered 0 -> confirmation on Enter)
//   - Setting: Indicate if Billing Rate is Zero = Indicate On Item (as found)
//   - Data used: QA_Item_GST12 (Rate-A 100); the rate is typed as 0 (the 'entered 0' branch of the spec), no item with Rate-A 0 was made
// Expected:
//   - Typing rate 0 and Enter shows the confirmation 'Are you sure you want to go with 0 rate?' (Yes / No)
// spec-hash: 1f41ac3579c9ed0c
import { test, expect } from '../../lib/fixtures';

test('Zero sale rate asks \'Do you want to continue with 0 Rate?\' on Enter → in QA Billing General → pick QA_Item_GST12 → Typing rate 0 and Enter shows the confirmation \'Are you sure you want…', { tag: ['@TC_GRBI_047', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_047', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Indicate if Billing Rate is Zero = Indicate On Item'] });
  // Precondition: Indicate if Billing Rate is Zero = Indicate On Item
  await app.ensureSetting('Indicate if Billing Rate is Zero = Indicate On Item', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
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
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 0
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  await app.screenshot('TC_GRBI_047');
  // Confirmation on Enter with rate 0
  await app.waitText('Are you sure you want to go with 0 rate?');
  await app.cleanup(async () => {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
