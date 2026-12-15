// TC_CMAS_006: Create Ledger shows tabs Licence Info, Contact Info, Bank Details, Loyalty Details, Others
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ui, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Manual steps: Master > Accounts Master > Ledger -> Create; Account Group Sundry Debtors
//   - KB: crawl pages_CHEMIST_AUTOMATION_AGENT.txt (Ledger/CREATE tabs)
//   - Open question: which Control Room settings hide Licence Info and Loyalty Details in other trades (crawl of other trades pending)
// Expected:
//   - The five tabs are present for a party ledger in the chemist company
// Destructive: yes
// spec-hash: b7da94bc3f5aaed2
import { test, expect } from '../../lib/fixtures';

test('Create Ledger shows tabs Licence Info, Contact Info, Bank Details, Loyalty Deta… → in QA Chemist → The five tabs are present for a party ledger in the chemist company', { tag: ['@TC_CMAS_006', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_006', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Default Sundry Debtors
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  // Licence Info tab shown
  await app.assertVisible('xpath=//a[normalize-space()="Licence Info"]');
  await app.click('xpath=//a[normalize-space()="Licence Info"]');
  await app.sleep(1.5);
  // Contact Info tab shown
  await app.assertVisible('xpath=//a[normalize-space()="Contact Info"]');
  await app.click('xpath=//a[normalize-space()="Contact Info"]');
  await app.sleep(1.5);
  // Bank Details tab shown
  await app.assertVisible('xpath=//a[normalize-space()="Bank Details"]');
  await app.click('xpath=//a[normalize-space()="Bank Details"]');
  await app.sleep(1.5);
  // Loyalty Details tab shown
  await app.assertVisible('xpath=//a[normalize-space()="Loyalty Details"]');
  await app.click('xpath=//a[normalize-space()="Loyalty Details"]');
  await app.sleep(1.5);
  // Others tab shown
  await app.assertVisible('xpath=//a[normalize-space()="Others"]');
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(1.5);
  await app.assertNoText('Something went wrong');
  await app.screenshot('TC_CMAS_006');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Back on Ledger Master, nothing saved
  await app.assertVisible('input[placeholder="Search here.."]');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
