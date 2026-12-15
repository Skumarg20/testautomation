// TC_GRBI_228: Ask Party in Retail Billing = Ask on Spacebar opens the party list only on Spacebar
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, retail-billing, settings, keyboard, unverified, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Ask Party in Retail Billing = Ask on Spacebar (value 2)
//   - Manual steps: Sale > Bill -> move past the party field with Enter; then go back and press Spacebar in the party field
//   - Open question: does Enter keep the Cash ledger and skip the list when value = 2? Re-check 2026-11-17: jira:MBC-5671 (Done) fixed 'Ask on spacebar'; careportal:296574 (Ask shows the party ledger window) and careportal:303052 (Don't Ask hides it) cover the other values; Ask on Spacebar itself is not described; live Billing crawl = Ask (select#ddl3017).
//   - KB: registry setting 2370 (2-Ask on Spacebar), Home_Delivery_v1.0.docx screenshot (Mobile No. and Name fields show 'Press SpaceBar' placeholders), crawl settings_CHEMIST_AUTOMATION_AGENT.txt ('Ask Party in Retail Billing = Ask on Spacebar')
// Expected:
//   - Without Spacebar the bill stays on Cash; Spacebar opens the party ledger list
// Destructive: yes
// spec-hash: 492df02486222b27
import { test, expect } from '../../lib/fixtures';

test('Ask Party in Retail Billing = Ask on Spacebar opens the party list only on Spac… → in QA Grocery → Without Spacebar the bill stays on Cash; Spacebar opens the party led…', { tag: ['@TC_GRBI_228', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_228', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Ask Party in Retail Billing = Ask on Spacebar'] });
  // Precondition: Ask Party in Retail Billing = Ask on Spacebar
  await app.ensureSetting('Ask Party in Retail Billing = Ask on Spacebar', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Ask Party in Retail Billing = Ask on Spacebar');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Enter through the party field
  await app.press('Enter', { target: '[formcontrolname="ledgerName"]' });
  await app.sleep(2);
  // Enter does not open the list
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Stays on Cash
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Back to the party field
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  // Spacebar opens the party ledger list
  await app.waitText('Select Party', { note: 'Spacebar opens the party ledger list' });
  await app.screenshot('TC_GRBI_228');
  await app.press('Escape');
  await app.sleep(1);
  await app.closeForm();
});
