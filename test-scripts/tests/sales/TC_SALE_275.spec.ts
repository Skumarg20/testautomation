// TC_SALE_275: Bulk share all bills
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-161 (Ajay row 161)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Select all → share
//   - Needs: any trade
// Expected:
//   - All selected bills should be shared
// spec-hash: f5193be3d4be3c5c
import { test, expect } from '../../lib/fixtures';

test('Bulk share all bills → in QA Grocery → All selected bills should be shared', { tag: ['@TC_SALE_275', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_275', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // Sale bill list
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Select all bills
  await app.click('.ag-header-select-all', { note: 'Select all bills' });
  await app.sleep(1);
  // Rows are ticked
  await app.assertVisible('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]][contains(@class,"ag-row-selected")]');
  // WhatsApp is not offered for several bills
  await app.assertNotVisible('xpath=//button[contains(normalize-space(),"Whatsapp")]');
  // Share all selected by Email
  await app.click('xpath=//button[contains(normalize-space(),"Email")]');
  await app.waitText('Email Attachment');
  await app.assertText('Select invoice attachment to send');
  await app.screenshot('TC_SALE_275');
  // Blocked here: sending needs a real mailbox
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Cancel"]', { insideModal: true });
});
