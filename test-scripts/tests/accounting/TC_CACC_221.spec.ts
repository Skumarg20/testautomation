// TC_CACC_221: In single entry Short amount cannot be entered before the main amount
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Receipt single entry -> select party -> click Short Amount first
//   - KB: reviewer-notes-voucher-web.md part 6 (no short (Cr) amount before the main amount; no amount before an account)
// Expected:
//   - Short amount cell is not editable until the main amount is entered; amount not editable before the account
// Destructive: yes
// spec-hash: a2d0981b37833232
import { test, expect } from '../../lib/fixtures';

test('In single entry Short amount cannot be entered before the main amount → in QA GST Billing General → pick QA_Party_Debtor → Short amount cell is not editable until the main amount is entered; a…', { tag: ['@TC_CACC_221', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_221', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Mode: Cash Account (default)
  await app.press('Enter');
  await app.sleep(1.5);
  // Amount before account
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { optional: true });
  await app.sleep(1);
  // Amount not editable before an account
  await app.assertNotVisible('#txt-drAmount-0');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Short Amount before main amount
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { optional: true });
  await app.sleep(1);
  // Short Amount not editable yet
  await app.assertNotVisible('#txt-crAmount-0');
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '500');
  await app.assertValue('#txt-drAmount-0', '500');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '10');
  // Short Amount accepts 10
  await app.assertValue('#txt-crAmount-0', '10');
  await app.screenshot('TC_CACC_221');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
