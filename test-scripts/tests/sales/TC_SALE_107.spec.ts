// TC_SALE_107: bill -item discount config- vol disc in lumpsum
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-213 (Ajay row 213)
//   - Group: Discount and scheme
//   - Manual steps: choose lumpsum for vol discounts->select item->apply discounts
//   - Needs: any trade
//   - Settings: Volume Discount 1st? (first of the two settings with this label, options perUnit/No/Lumpsum/Percentage) = Lumpsum; the steps set it (it was No)
// Expected:
//   - Vol. Disc1 = 50 on 5 x 100 gives Volume Disc. 50.00 and Invoice Value 450.00
//   - Adding Disc 1 = 10% gives Item Disc. 1 45.00 (on 450) and Invoice Value 405.00
// Destructive: yes
// spec-hash: 541026912c175a51
import { test, expect } from '../../lib/fixtures';

test('bill -item discount config- vol disc in lumpsum → in QA Pharma Distribution → set Volume Discount 1st? #1 = Lumpsum → Vol. Disc1 = 50 on 5 x 100 gives Volume Disc. 50.00 and Invoice Value…', { tag: ['@TC_SALE_107', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_107', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['options perUnit/No/Lumpsum/Percentage) = Lumpsum'] });
  // Precondition: options perUnit/No/Lumpsum/Percentage) = Lumpsum
  await app.ensureSetting('options perUnit/No/Lumpsum/Percentage) = Lumpsum', { optionalEnv: true });
  // Item discount config: Volume Discount 1st = Lumpsum
  await app.setSetting('Volume Discount 1st? #1 = Lumpsum');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Grid has a Vol. Disc1 column
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="volumediscount"]');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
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
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB1
  await app.press('Enter', { note: 'Batch QAB1' });
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 5
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-free-0:focus');
  // Free
  await app.press('Enter');
  await app.sleep(1);
  // Rate 100
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-discount1-0:focus');
  // Disc 1 empty for now
  await app.press('Enter');
  await app.sleep(1);
  // Vol. Disc1 cell
  await app.assertVisible('#txt-volumediscount-0:focus');
  await app.press('Control+A');
  // Volume discount 50 (lumpsum)
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // Volume Disc. 50.00 (lumpsum, not 50 x 5)
  await app.assertVisible('xpath=//li[contains(.,"Volume Disc.") and contains(.,"50.00")]');
  // Invoice 5 x 100 - 50 = 450.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"450.00")]');
  await app.screenshot('TC_SALE_107_vol');
  // Back to Disc 1 of the line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.sleep(1);
  await app.press('Control+A');
  // Disc 1 = 10%
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // Disc 1 = 10% of (500 - 50) = 45.00: volume discount comes first
  await app.assertVisible('xpath=//li[contains(.,"Item Disc. 1") and contains(.,"45.00")]');
  await app.assertVisible('xpath=//li[contains(.,"Volume Disc.") and contains(.,"50.00")]');
  // Invoice 500 - 50 - 45 = 405.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"405.00")]');
  await app.screenshot('TC_SALE_107');
  // Close the 'update changed discount' choice
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
