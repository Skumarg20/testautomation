// TC_SALE_263: Share on whatsapp
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-053 (Ajay row 53)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: create bill->share on whatsapp
//   - Needs: external service, skip or mock
//   - Data: saved sale bill 0000003 of QA_Party_Debtor (party has a mobile number)
// Expected:
//   - bill should be shared
// spec-hash: ae0112cc24b7c2ac
import { test, expect } from '../../lib/fixtures';

test('Share on whatsapp → in QA Mobile Trade → go to /dashboard → bill should be shared', { tag: ['@TC_SALE_263', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_263', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Start on the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  // Bill 0000003 of QA_Party_Debtor in the list
  await app.waitText('0000003');
  await app.sleep(2);
  // Select bill 0000003
  await app.click('xpath=//div[@col-id="entryNo" and normalize-space(.)="0000003"]', { note: 'Select bill 0000003' });
  await app.waitText('Printout Details');
  // Clicking the bill row ticks its checkbox
  await app.sleep(1.5);
  // WhatsApp button appears in the list header for one selected bill
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Whatsapp")]');
  // Share on WhatsApp: opens WhatsApp Web (web.whatsapp.com/send) in a new tab with the party's mobile and the bill message
  await app.click('xpath=//button[contains(normalize-space(.),"Whatsapp")]');
  await app.sleep(4);
  // No missing-mobile warning for QA_Party_Debtor (has a mobile number)
  await app.assertNoText('Mobile No. not found');
  await app.screenshot('TC_SALE_263');
});
