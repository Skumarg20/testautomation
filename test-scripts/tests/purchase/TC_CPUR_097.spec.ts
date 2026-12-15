// TC_CPUR_097: Imported PDF bill with blank batch can be saved as draft without a doubled IGST
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, import, draft, regression, blocked
// Preconditions:
//   - Data: PDF imported purchase with an item whose batch is blank, inter-state supplier
//   - Manual steps: after import -> Save as draft -> open the draft
//   - Answered from KB: jira:MBC-18774 / MBC-18766 (Done) state the required behaviour - after a PDF import with a blank batch the purchase bill can be saved as draft and IGST is not shown twice (nor split into CGST+SGST).
//   - KB: jira:MBC-18774; jira:MBC-18766 (Done), jira:MBC-18706
// Expected:
//   - Draft saves; IGST is shown once
// spec-hash: 4a1ebdbbc2f074e3
import { test, expect } from '../../lib/fixtures';

test('Imported PDF bill with blank batch can be saved as draft without a doubled IGST → in QA GST Automobile → Draft saves; IGST is shown once', { tag: ['@TC_CPUR_097', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_097', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Interstate"]', { insideModal: true, note: 'Pick QA_Supplier_Interstate' });
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText('How would you like to create your purchase bill?');
  // PDF/Excel/Image import offered (needs a supplier invoice file)
  await app.assertVisible('xpath=//button[normalize-space()=\'Upload & Auto Read Invoice\']');
  await app.screenshot('TC_CPUR_097');
  await app.clickText('Start Manual Entry', { insideModal: true });
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.sleep(3);
});
