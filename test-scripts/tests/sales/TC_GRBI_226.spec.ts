// TC_GRBI_226: Ask Party in Retail Billing defaults to Don't Ask for Supermarket and Billing: sale bill starts on Cash
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, retail-billing, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Ask Party in Retail Billing (CR 2370): default value in a new company of type 3 and type 17
//   - Manual steps: Sale > Bill (Alt+N) -> watch whether the party ledger window opens
//   - KB: registry setting 2370 (6th index 0-Don't Ask 1-Ask 2-Ask on Spacebar; base 1, business types 3, 5 and 17 = 0, migration 18.6), careportal:303052
// Expected:
//   - The setting shows Don't Ask; the sale bill opens on the cash ledger without the party ledger window
// Destructive: yes
// spec-hash: ed466e141b953bc3
import { test, expect } from '../../lib/fixtures';

test('Ask Party in Retail Billing defaults to Don\'t Ask for Supermarket and Billing… → in QA Grocery → The setting shows Don\'t Ask; the sale bill opens on the cash ledger w…', { tag: ['@TC_GRBI_226', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_226', createsData: false });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Default for Supermarket
  await app.assertSetting('Ask Party in Retail Billing = Don\'t Ask');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // No party ledger window opens
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Bill starts on the cash ledger
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_GRBI_226');
  await app.closeForm();
});
