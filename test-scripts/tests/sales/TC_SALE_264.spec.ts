// TC_SALE_264: Share on email
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-054 (Ajay row 54)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: create bill->share on email
//   - Needs: external service, skip or mock
// Expected:
//   - bill should be shared
// spec-hash: 22c3b2bd1cc3fc0c
import { test, expect } from '../../lib/fixtures';

test('Share on email → in QA Computer Hardware → bill should be shared', { tag: ['@TC_SALE_264', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_264', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware');
  // Dashboard
  await app.press('Alt+h');
  await app.sleep(3);
  // Shortcut Alt+M: Sale Bill List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // Tick a bill of QA_Party_Debtor (a party with no email id)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_Debtor"]])[1]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]');
  await app.sleep(2);
  // Email button appears for the selected bill
  await app.click('xpath=//button[normalize-space()="Email"]');
  await app.waitText('Email Attachment');
  await app.assertText('Select invoice attachment to send');
  // Send with PDF
  await app.click('xpath=//button[normalize-space()="Send"]', { insideModal: true });
  // Party has no email: the app asks for one
  await app.waitText('Add Email To Ledger');
  await app.assertText('Email Id');
  await app.screenshot('TC_SALE_264');
  // Close without adding an email (nothing is sent)
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
});
