// TC_SALE_250: Check Bulk action button if its functionality working properly or not
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-053 (Sale checklist row 53)
//   - Group: General
//   - Needs: any trade
//   - Data: 4 sale bills dated today (0000001-0000004)
// Expected:
//   - Bulk Action on the GST Invoice List offers Invoice Bulk Download (period, Party, Email, Send Email / Send PDF) and sends the selected invoices
// spec-hash: 875026c93332c36f
import { test, expect } from '../../lib/fixtures';

test('Check Bulk action button if its functionality working properly or not → in QA Billing General → Bulk Action on the GST Invoice List offers Invoice Bulk Download (per…', { tag: ['@TC_SALE_250', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_250', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // Sale bill list (GST Invoice List)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  await app.clickText('Bulk Action');
  // Bulk Action offers Invoice Bulk Download
  await app.assertVisible('xpath=//*[normalize-space()="Invoice Bulk Download"]');
  await app.clickText('Invoice Bulk Download');
  // Invoice Bulk Download: period, Party, Email
  await app.waitText('Invoices Selected');
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Send Email"]');
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Send PDF"]');
  await app.screenshot('TC_SALE_250');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Cancel"]', { insideModal: true });
  await app.sleep(2);
});
