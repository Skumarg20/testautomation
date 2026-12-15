// TC_SALE_266: Share in bulk
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-056 (Ajay row 56)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: share multiple created bills on whatsapp,email or SMS
//   - Needs: external service, skip or mock
//   - Data: sale bills 0000001 and 0000002 (QA_Party_Debtor) exist with today's date
// Expected:
//   - all bills should be shared
// spec-hash: c8ac21e6c3c20442
import { test, expect } from '../../lib/fixtures';

test('Share in bulk → in QA Pharma Distribution → open Dashboard → all bills should be shared', { tag: ['@TC_SALE_266', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_266', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Let the list load
  await app.sleep(6);
  // Bulk Action menu before selecting
  await app.click('xpath=//button[normalize-space()="Bulk Action"]');
  // Only bulk download; no WhatsApp/SMS bulk share
  await app.assertText('Invoice Bulk Download');
  await app.press('Escape');
  await app.sleep(1);
  // Tick bill 0000001
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="0000001"]]//div[@col-id="0"]');
  // Tick bill 0000002
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="0000002"]]//div[@col-id="0"]');
  await app.sleep(1);
  // With bills ticked: Upload, Print, Email, Export appear
  await app.assertVisible('xpath=//button[contains(normalize-space(),"Email")]');
  await app.assertVisible('xpath=//button[contains(normalize-space(),"Print")]');
  // Share the ticked bills by email
  await app.click('xpath=//button[contains(normalize-space(),"Email")]');
  // Choose the attachment type
  await app.waitText('Email Attachment', { note: 'Choose the attachment type' });
  await app.assertText('Select invoice attachment to send');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="PDF"]');
  await app.screenshot('TC_SALE_266');
  // Cancel: sending email cannot be done here
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Cancel"]', { insideModal: true });
  await app.sleep(1);
});
