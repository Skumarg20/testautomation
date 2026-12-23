// TC_SALE_271: Email without email ID
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-157 (Ajay row 157)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Select party without email → share
//   - Needs: external service, skip or mock
// Expected:
//   - Sharing a bill on email for a party without an email id asks for the Email Id (Add Email To Ledger)
//   - An empty or invalid Email Id shows: Please Enter A Valid Email Id!
// spec-hash: ae9e778b0624cffc
import { test, expect } from '../../lib/fixtures';

test('Email without email ID → in QA Computer Hardware → Sharing a bill on email for a party without an email id asks for the…', { tag: ['@TC_SALE_271', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_271', verifiedOn: '2026-11-18', createsData: false });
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
  // Try to go on with an empty Email Id
  await app.press('Enter');
  // Validation message
  await app.waitText('Please Enter A Valid Email Id!');
  await app.screenshot('TC_SALE_271');
  // Close without adding an email (nothing is sent)
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
});
