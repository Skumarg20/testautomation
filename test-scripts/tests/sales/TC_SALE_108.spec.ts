// TC_SALE_108: bill -item discount config- vol disc in percentage
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-214 (Ajay row 214)
//   - Group: Discount and scheme
//   - Manual steps: choose percentage for vol discounts->select item->apply discounts
//   - Needs: any trade
//   - Setting: Volume Discount 1st? #1 (Control Room, sale; options perUnit/No/Lumpsum/Percentage) = Percentage, set in the steps and put back to No at the end
//   - Data: QA_Item_GST12 (sale rate 100)
// Expected:
//   - With Volume Discount 1st = Percentage, Vol. Disc1 10 on 5 x 100 gives Volume Disc. 50.00 and Invoice Value 450.00
// Destructive: yes
// spec-hash: ed2e2e123bb3ea00
import { test, expect } from '../../lib/fixtures';

test('bill -item discount config- vol disc in percentage → in QA Billing General → set Volume Discount 1st? #1 = Percentage → With Volume Discount 1st = Percentage, Vol. Disc1 10 on 5 x 100 gives…', { tag: ['@TC_SALE_108', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_108', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Control Room: volume discount 1st in percentage
  await app.setSetting('Volume Discount 1st? #1 = Percentage');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Vol. Disc1 column is in the grid
  await app.waitText('Vol. Disc1');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Qty 5
  await app.press('5', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Sale rate 100
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-volumediscount-0' });
  await app.press('1', { target: '#txt-volumediscount-0' });
  await app.sleep(0.5);
  // Vol. Disc1 = 10 (%)
  await app.press('0', { target: '#txt-volumediscount-0' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-volumediscount-0' });
  await app.sleep(2);
  // Line keeps Vol. Disc1 10
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[@col-id="volumediscount" and contains(.,"10")]');
  // Volume Disc. = 10% of 5 x 100 = 50.00
  await app.assertVisible('xpath=//*[normalize-space()="Volume Disc."]/following::*[contains(normalize-space(),"50.00")][1]');
  // Invoice Value 500 - 50 = 450.00
  await app.assertText('450.00');
  await app.screenshot('TC_SALE_108');
  // Close the bill without saving
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Put the setting back
  await app.setSetting('Volume Discount 1st? #1 = No');
});
