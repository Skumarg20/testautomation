// TC_CSAL_043: Two volume discounts in percent mode do not cascade (50% + 50% of 1000 = 1000)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, calculation, discount, boundary, passed
// Preconditions:
//   - Settings: Volume Discount 1st and 2nd = Percentage (mode E)
//   - Data: item rate 1000 qty 1, vol disc 1 = 50%, vol disc 2 = 50%
//   - KB: transaction-flow.md 7ac (second percent volume discount is not applied on the reduced amount; cascade term commented out)
//   - Open question for PO: is non-cascading intended? A user would expect 750
//   - Settings: Volume Discount 1st? #1 = Percentage and Volume Discount 2nd? #1 = Percentage, set by the steps and put back to No at the end
//   - Data used: QA_Item_GST12 10 x 100 = 1000, Vol. Disc1 10%, Vol. Disc2 5% (50% + 50% from the case cannot be entered: 50% drops the value below cost 800, a loss alert shows and the cursor then skips Vol. Disc2)
// Expected:
//   - Volume discounts in percent do not cascade: 10% + 5% of 1000 = 100 + 50 = Volume Disc. 150.00 (not 145.00), Invoice Value 850.00 (same rule as 50% + 50% = 1000)
// Destructive: yes
// spec-hash: a1720048e6176698
import { test, expect } from '../../lib/fixtures';

test('Two volume discounts in percent mode do not cascade (50% + 50% of 1000 = 1000) → in QA Billing General → Volume discounts in percent do not cascade: 10% + 5% of 1000 = 100 +…', { tag: ['@TC_CSAL_043', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_043', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Volume Discount 1st and 2nd = Percentage'] });
  // Precondition: Volume Discount 1st and 2nd = Percentage
  await app.ensureSetting('Volume Discount 1st and 2nd = Percentage', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Volume discount 1 in percent
  await app.setSetting('Volume Discount 1st? #1 = Percentage');
  await app.waitText('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Volume discount 2 in percent
  await app.setSetting('Volume Discount 2nd? #1 = Percentage');
  await app.waitText('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.waitText('Vol. Disc1');
  await app.waitText('Vol. Disc2');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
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
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-volumediscount-0' });
  await app.press('1', { target: '#txt-volumediscount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-volumediscount-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-volumediscount-0' });
  await app.sleep(1.5);
  // Loss alert (value below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-volumediscount2-0' });
  await app.press('5', { target: '#txt-volumediscount2-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-volumediscount2-0' });
  await app.sleep(2);
  // Loss alert (value below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Volume Disc. = 10% of 1000 + 5% of 1000 = 100 + 50 (no cascade; cascading would give 145.00)
  await app.assertVisible('xpath=//*[normalize-space()="Volume Disc."]/following::*[contains(normalize-space(),"150.00")][1]');
  // Invoice Value 850.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"850.00")]');
  await app.screenshot('TC_CSAL_043');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.setSetting('Volume Discount 2nd? #1 = No');
    await app.press('Alt+H');
    // Put the settings back
    await app.setSetting('Volume Discount 1st? #1 = No');
  });
});
