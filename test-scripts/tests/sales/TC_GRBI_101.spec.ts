// TC_GRBI_101: F8 on the quantity cell does nothing weighing-related when 'Weighing Scale Required' = No
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, weighing, settings, negative, unverified, passed
// Preconditions:
//   - Settings: Weighing Scale Required = No
//   - Manual steps: Sale > POS (and Sale > Bill) -> add an item -> Qty cell -> F8
//   - KB: pos-counter-sale.md section 8 (readportsetting() loads settings only when 4332 == 'T', pos.component.ts:4927-4937)
//   - Open question: does F8 on the qty cell fall through to another shortcut when the setting is off? Re-check 2026-11-17: no KB source found; live Billing crawl Weighing Scale Required (select#ddl4332) = No.
//   - Setting as found: Weighing Scale Required = No (the steps assert it)
//   - Checked in Sale > Bill only; Sale > POS needs POS? = Yes, which is irreversible in this QA company (not changed)
// Expected:
//   - No 'Device not found' alert and no quantity change from a scale
// spec-hash: aefae5e837d5c08d
import { test, expect } from '../../lib/fixtures';

test('F8 on the quantity cell does nothing weighing-related when \'Weighing Scale Requ… → in QA Billing General → pick QA_Item_GST5 → No \'Device not found\' alert and no quantity change from a scale', { tag: ['@TC_GRBI_101', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_101', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Weighing Scale Required = No'] });
  // Precondition: Weighing Scale Required = No
  await app.ensureSetting('Weighing Scale Required = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertSetting('Weighing Scale Required = No');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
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
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST5"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '2');
  // F8 on the quantity cell
  await app.press('F8', { target: '#txt-quantity-0' });
  await app.sleep(3);
  await app.screenshot('TC_GRBI_101');
  // No 'Device not found' alert
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Device")]');
  // No popup at all
  await app.assertNotVisible('xpath=//ngb-modal-window');
  // Quantity unchanged
  await app.assertValue('#txt-quantity-0', '2');
  // Cursor stays on the quantity cell
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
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
  });
});
