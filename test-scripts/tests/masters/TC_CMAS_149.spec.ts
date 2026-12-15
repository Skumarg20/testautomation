// TC_CMAS_149: Discount Master > Party Wise Agency Discount screen opens the party list
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, ui, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Party Wise Agency Discount = Yes
//   - Manual steps: Master > Discount Master > Party Wise Agency Discount
//   - KB: crawl (page exists); ledger-and-account-masters.md#4-2; careportal:308446#0, onedrive PRICELIST.docx#2 (Agency Wise Discount screen: Agency, Discount, Special Rate)
//   - Open question: re-checked KB - careportal:308446 sets Party wise Agency/Company Discount from Master > Account Master > Ledger, not from a Discount Master party list; which entry point is current?
// Expected:
//   - A list of parties; choosing one opens the agency discount grid headed with the agency caption
// Destructive: yes
// spec-hash: 3d5382dc760051fe
import { test, expect } from '../../lib/fixtures';

test('Discount Master > Party Wise Agency Discount screen opens the party list → in QA Pharma Distribution → A list of parties; choosing one opens the agency discount grid headed…', { tag: ['@TC_CMAS_149', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_149', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Party Wise Agency Discount = Yes'] });
  // Precondition: Party Wise Agency Discount = Yes
  await app.ensureSetting('Party Wise Agency Discount = Yes', { optionalEnv: true });
  // Precondition
  await app.ensureSetting('Party Wise Agency Discount = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Agency Discount
  await app.fill('input[placeholder="Type to search"]', 'Agency Discount', { insideModal: true });
  await app.sleep(2);
  // Open Master / Discount Master / Party Wise Agency Discount
  await app.click('xpath=//p[normalize-space()="Master / Discount Master / Party Wise Agency Discount"]', { insideModal: true });
  await app.waitText('Party');
  await app.sleep(2);
  // Party list shown
  await app.assertVisible('xpath=//div[@role="row"]');
  // Open the first party
  await app.dblclick('xpath=(//div[@role="row"][.//div[@col-id]])[1]');
  await app.sleep(3);
  // Disc. % column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(),"Disc")]');
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(),"Agency")]');
  await app.screenshot('TC_CMAS_149');
  await app.press('Escape');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
