// TC_SALE_249: Verify if the custom filter is working properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-050 (Sale checklist row 50)
//   - Group: General
//   - Needs: any trade
//   - Data: today's sale bills include Paid, Partial and UnPaid bills and amounts 100.00, 150.00, 1,295.00 (the list opens on Today)
// Expected:
//   - Status = Partial shows only Partial bills
//   - Sale Above 120 hides bills of 100.00 and keeps 150.00 and 1,295.00
// spec-hash: 05772a5757b0683a
import { test, expect } from '../../lib/fixtures';

test('Verify if the custom filter is working properly → in QA Pharma Distribution → open Dashboard → save → Status = Partial shows only Partial bills', { tag: ['@TC_SALE_249', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_249', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Let the list load
  await app.sleep(6);
  // Before: Paid, Partial and UnPaid bills listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"0")]]//div[@col-id="Status" and normalize-space()="Paid"]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"0")]]//div[@col-id="Status" and normalize-space()="UnPaid"]');
  // Filter
  await app.press('F10');
  await app.waitText('GST Invoice Filters');
  // Status = Partial
  await app.select('#txtstatusform', 'Partial');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Submit"]', { insideModal: true });
  await app.sleep(4);
  // Partial bills shown
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"0")]]//div[@col-id="Status" and normalize-space()="Partial"]');
  // No Paid/UnPaid bill left
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"0")]]//div[@col-id="Status" and normalize-space()!="Partial"]');
  await app.screenshot('TC_SALE_249a');
  // Filter again
  await app.press('F10');
  await app.waitText('GST Invoice Filters');
  // Status = All
  await app.select('#txtstatusform', 'All');
  await app.click('#txtAmountform', { insideModal: true });
  // Sale Above 120
  await app.fill('#txtAmountform', '120', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Submit"]', { insideModal: true });
  await app.sleep(4);
  // Bills above 120 shown (1,295.00, 150.00)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"0")]]//div[@col-id="totaliteminvoice" and contains(.,"1,295.00")]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"0")]]//div[@col-id="totaliteminvoice" and contains(.,"150.00")]');
  // 100.00 bills filtered out
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"0")]]//div[@col-id="totaliteminvoice" and normalize-space()="100.00"]');
  await app.screenshot('TC_SALE_249');
});
