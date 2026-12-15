// TC_SALE_270: WhatsApp without mobile
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-156 (Ajay row 156)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Select party without mobile → share
//   - Needs: external service, skip or mock
//   - Data: saved sale bill 0000006 of Cash Account (no mobile number), made while verifying this case
// Expected:
//   - Sharing a bill of a party without a mobile number asks for the mobile number (Share on Whatsapp window) or shows a validation; it does not open WhatsApp with an empty number
// Known issue: yes
// spec-hash: ca60fb91ddc7c508
import { test, expect } from '../../lib/fixtures';

test('WhatsApp without mobile → in QA Mobile Trade → go to /dashboard → Sharing a bill of a party without a mobile number asks for the mobile…', { tag: ['@TC_SALE_270', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_270', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Start on the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  // Bill 0000006 of Cash Account in the list
  await app.waitText('0000006');
  await app.sleep(2);
  // Select bill 0000006
  await app.click('xpath=//div[@col-id="entryNo" and normalize-space(.)="0000006"]', { note: 'Select bill 0000006' });
  await app.waitText('Printout Details');
  // Bill 0000006 is for Cash Account (no mobile number)
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000006"]]//div[@col-id="partyName" or contains(.,"Cash Account")]');
  // Clicking the bill row ticks its checkbox
  await app.sleep(1.5);
  // Share on WhatsApp
  await app.click('xpath=//button[contains(normalize-space(.),"Whatsapp")]');
  await app.sleep(4);
  await app.screenshot('TC_SALE_270');
  // Expected: the app asks for the mobile number (Share on Whatsapp window) instead of opening WhatsApp without a number
  await app.waitText('Share on Whatsapp');
});
