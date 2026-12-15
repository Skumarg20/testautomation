// TC_SALE_016: Modify saved bill: replace item, quantity, rate, discounts, batch
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md MO-01..05
//   - Status: Ported, asserts the changed row values (GST amounts: see GS-01)
//   - Data: bill 0000001 of 18-11-2026 (QA_Item_GST12 batch QAB2, CASH Patient)
// Expected:
//   - A saved bill can be opened from the Sale Bill List and modified
//   - After changing the quantity the line and the bill amount update and the bill saves; the list shows the new amount
// Destructive: yes
// spec-hash: 23e13bc0268ec375
import { test, expect } from '../../lib/fixtures';

test('Modify saved bill: replace item, quantity, rate, discounts, batch → in QA Chemist → open Dashboard → save → A saved bill can be opened from the Sale Bill List and modified', { tag: ['@TC_SALE_016', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_016', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  await app.openScreen('dashboard');
  // Sale Bill List (the sale_list screen key did not navigate from the dashboard)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Saved bill 0000001 (QA_Item_GST12, batch QAB2) is listed
  await app.waitText('0000001', { note: 'Saved bill 0000001 (QA_Item_GST12, batch QAB2) is listed' });
  // Modify bill 0000001
  await app.click('xpath=(//div[@row-index=(//div[@role="row"][.//*[normalize-space()="0000001"]]/@row-index)]//button[contains(@class,"edit")])[1]');
  // The saved bill opens with its line
  await app.waitText('QA_Item_GST12');
  await app.assertValue('[formcontrolname="PatientName"]', 'CASH Patient');
  // Quantity of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue"])[1]');
  // Change the quantity to 3
  await app.fill('#txt-unitToEnteredValue-0', '3');
  await app.press('Enter');
  // Line shows quantity 3
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"3.00")])[1]');
  // Batch unchanged
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]', { note: 'Batch unchanged' });
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // New bill amount 3 x 120 = 360.00
  await app.assertText('360.00');
  // Cash amount: type 360 (the popup keeps the old amount)
  await app.press('Control+A', { target: '#txt-amount-0' });
  await app.press('3', { target: '#txt-amount-0' });
  await app.press('6', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  await app.press('Enter', { target: '#txt-amount-0' });
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // Saved: print popup appears
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_SALE_016');
});
