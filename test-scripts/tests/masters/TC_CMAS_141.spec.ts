// TC_CMAS_141: Party wise Special Rate opens with the Create Ledger tabs in the crawl
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, ui, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Rate Master > Party Wise Special Rate -> Create
//   - KB: crawl (Party Wise Special Rate/CREATE shows tabs Licence Info, Contact Info, Bank Details, Loyalty Details, Others); ledger-and-account-masters.md#4-1 (opened as a modal titled 'Party Wise Special Rate' from the ledger list); careportal:298160#0 (re-checked)
//   - Open question: re-checked KB - careportal:298160 says Master > Rate Master > Party wise Special Rate opens a 'Party wise Special Rates' window; Create opening the ledger form is not documented - likely not intended.
// Expected:
//   - Record which form opens; the special-rate grid opens from a selected party
// Destructive: yes
// spec-hash: ce6ed366810e08cf
import { test, expect } from '../../lib/fixtures';

test('Party wise Special Rate opens with the Create Ledger tabs in the crawl → in QA Billing General → Record which form opens; the special-rate grid opens from a selected…', { tag: ['@TC_CMAS_141', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_141', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Special Rate
  await app.fill('input[placeholder="Type to search"]', 'Special Rate', { insideModal: true });
  await app.sleep(2);
  // Open Party Wise Special Rate
  await app.click('xpath=//p[contains(normalize-space(),"Party Wise Special Rate")]', { insideModal: true });
  await app.sleep(3);
  await app.waitText('Party Wise Special Rate');
  // Create
  await app.press('F2');
  await app.sleep(3);
  await app.assertText('Licence Info');
  await app.assertText('Contact Info');
  await app.assertText('Bank Details');
  await app.assertText('Others');
  await app.assertNoText('Error');
  await app.screenshot('TC_CMAS_141_create');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Select the first party
  await app.click('xpath=(//div[@role="row"][@row-index="0"])[1]', { note: 'Select the first party' });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Party Wise Special Rate');
  // Special-rate item grid shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")]');
  await app.assertNoText('Error');
  await app.screenshot('TC_CMAS_141');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
