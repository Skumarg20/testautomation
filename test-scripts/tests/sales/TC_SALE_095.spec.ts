// TC_SALE_095: Modify saved bill discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-111 (Ajay row 111)
//   - Group: Discount and scheme
//   - Manual steps: Reopen bill → change discount
//   - Needs: any trade
// Expected:
//   - Discount and total should update correctly
// Destructive: yes
// spec-hash: e12f8581d0650ee6
import { test, expect } from '../../lib/fixtures';

test('Modify saved bill discount → in QA Pharma Distribution → open Dashboard → save → Discount and total should update correctly', { tag: ['@TC_SALE_095', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_095', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Saved bill 0000001 of QA_Party_Debtor
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="0000001"]]');
  // Modify (pencil)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="0000001"]]//button[contains(@class,"edit")]');
  // Saved bill reopened with its lines
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Disc 1.% of line 1 (QA_Item_GST12, 7 x 100)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.press('Control+A');
  // Discount 15%
  await app.press('1');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1.5);
  // Update Change Discount: Don't Store
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Store"]', { insideModal: true });
  await app.sleep(1.5);
  // Line discount 15%
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"15.00")]');
  // Total Disc. = 15% of 700 = 105.00
  await app.assertText('105.00');
  // Invoice Value 1,400 - 105 = 1,295.00
  await app.assertText('1,295.00');
  // Save the modified bill
  await app.press('F10');
  // Saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.waitText('GST Invoice List');
  // List shows the new bill amount
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="0000001"]]//div[@col-id="totaliteminvoice" and contains(.,"1,295.00")]');
  await app.screenshot('TC_SALE_095');
});
