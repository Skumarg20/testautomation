// TC_GRBI_287: Customer ledger shows the Loyalty Details tab when Loyalty Management = Yes
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, loyalty, masters, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes, then No
//   - Manual steps: Master > Accounts Master > Ledger > Create -> look at the tabs
//   - Open question: is the 'Loyalty Details' tab gated by CR 4165 (crawl taken with Loyalty Management = Yes)? Re-check 2026-11-17: no KB source found; live Billing crawl Loyalty Management (select#ddl4165) = No (ledger pages of that company were not crawled).
//   - KB: crawl pages_CHEMIST_AUTOMATION_AGENT.txt (Ledger CREATE tabs: Licence Info, Contact Info, Bank Details, Loyalty Details, Others), settings_CHEMIST_AUTOMATION_AGENT.txt (Loyalty Management = Yes), registry 4165 (backend files Ledger.cs)
// Expected:
//   - With Yes the ledger form has a 'Loyalty Details' tab; with No the tab is hidden
// Destructive: yes
// spec-hash: 33521839bafda3b4
import { test, expect } from '../../lib/fixtures';

test('Customer ledger shows the Loyalty Details tab when Loyalty Management = Yes → in QA Grocery → set Loyalty Management = Yes → With Yes the ledger form has a \'Loyalty Details\' tab; with No the tab…', { tag: ['@TC_GRBI_287', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_287', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Loyalty Management = Yes'] });
  // Precondition: Loyalty Management = Yes
  await app.ensureSetting('Loyalty Management = Yes', { optionalEnv: true });
  await app.setSetting('Loyalty Management = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  // Loyalty Details tab
  await app.assertVisible('xpath=//a[normalize-space()="Loyalty Details"]');
  await app.click('xpath=//a[normalize-space()="Loyalty Details"]');
  await app.sleep(1);
  await app.screenshot('TC_GRBI_287_yes');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Loyalty Management = No');
  await app.reload();
  await app.sleep(3);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Hidden with No
  await app.assertNotVisible('xpath=//a[normalize-space()="Loyalty Details"]');
  await app.screenshot('TC_GRBI_287_no');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
