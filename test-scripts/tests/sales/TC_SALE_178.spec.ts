// TC_SALE_178: Cancel modified bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-113 (Ajay row 113)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Open bill → make changes → cancel
//   - Needs: any trade
//   - Data: saved sale bill 0000001 at 52.00 (set by TC_SALE_143)
// Expected:
//   - Original bill should remain unchanged
// spec-hash: d5054fcacde67775
import { test, expect } from '../../lib/fixtures';

test('Cancel modified bill → in QA Automobile → Original bill should remain unchanged', { tag: ['@TC_SALE_178', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_178', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Saved bill 0000001 is 52.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and contains(.,"0000001")]]//div[@col-id="totaliteminvoice" and contains(.,"52.00")]');
  // Edit (F3) bill 0000001
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and contains(.,"0000001")]]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  // Rate of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(2);
  await app.press('4');
  // Change rate to 45
  await app.press('5');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Changed on screen to 45
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"45.00")]');
  await app.sleep(3);
  // Leave the empty next line
  await app.press('Escape');
  await app.sleep(2);
  // Close (Esc) without saving; app asks: Are you sure you want to exit this voucher without saving?
  await app.click('xpath=//button[contains(.,"Esc") and contains(.,"Close")]');
  await app.sleep(2);
  // Yes, exit without saving
  await app.clickText('Yes', { insideModal: true });
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Bill still 52.00 in the list
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and contains(.,"0000001")]]//div[@col-id="totaliteminvoice" and contains(.,"52.00")]');
  // Edit (F3) bill 0000001
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and contains(.,"0000001")]]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  // Reopened bill still has rate 52
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"52.00")]');
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"52.00")]');
  await app.screenshot('TC_SALE_178_8808');
});
