// TC_SALE_143: Modify saved bill rate
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-110 (Ajay row 110)
//   - Group: GST and tax
//   - Manual steps: Reopen bill → change rate
//   - Needs: any trade
//   - Data: saved sale bill 0000001 (Cash Account, QA_Item_GST5 x 1)
// Expected:
//   - Amount/tax/total should update correctly
// Destructive: yes
// spec-hash: d9e26367d5cfa291
import { test, expect } from '../../lib/fixtures';

test('Modify saved bill rate → in QA Automobile → save → Amount/tax/total should update correctly', { tag: ['@TC_SALE_143', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_143', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile');
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Edit (F3) bill 0000001
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and contains(.,"0000001")]]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  // Rate of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(2);
  await app.press('5');
  // Change rate to 52
  await app.press('2');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Line amount 1 x 52
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"52.00")]');
  // Invoice value updated before saving
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"52.00")]');
  // Save the modified bill
  await app.press('F10');
  // Saved; print popup opens
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Back on the bill list
  await app.waitText('GST Invoice List');
  // List shows the new amount 52
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and contains(.,"0000001")]]//div[@col-id="totaliteminvoice" and contains(.,"52.00")]');
  await app.screenshot('TC_SALE_143_8808');
});
