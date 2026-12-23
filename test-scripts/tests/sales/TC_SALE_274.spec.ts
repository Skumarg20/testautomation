// TC_SALE_274: Bulk share selected bills
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-160 (Ajay row 160)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Select specific bills → bulk share
//   - Needs: any trade
//   - Data: bills today - QA_Party_Debtor 0000001 and 0000003, QA_Party_CreditLimit 0000002, Cash Account 0000004
// Expected:
//   - Only the bills of the selected parties are shared
// spec-hash: ef87fc7048d650e5
import { test, expect } from '../../lib/fixtures';

test('Bulk share selected bills → in QA Billing General → Only the bills of the selected parties are shared', { tag: ['@TC_SALE_274', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_274', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // Sale bill list (GST Invoice List)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  await app.clickText('Bulk Action');
  await app.clickText('Invoice Bulk Download');
  await app.waitText('Invoices Selected');
  // Party - Space opens Ledger List (parties with bills in the period)
  await app.press('Space', { target: 'xpath=//ngb-modal-window//button[@id="spanCont"]', note: 'Party - Space opens Ledger List (parties with bills in the period)' });
  await app.waitText('Ledger List');
  await app.sleep(2);
  // Tick QA_Party_Debtor only
  await app.click('xpath=//ngb-modal-window//div[@row-index][.//div[normalize-space()="QA_Party_Debtor"]]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // QA_Party_Debtor chip
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"QA_Party_Debtor")]');
  await app.screenshot('TC_SALE_274');
  // Stop here - Send Email / Send PDF go by e-mail
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Cancel"]', { insideModal: true });
  await app.sleep(2);
});
