// TC_CMAS_155: Master > Party Incentive lists M.R. ledgers to set incentives
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, ui, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: M.R.Master = Yes
//   - Manual steps: Master > Party Incentive
//   - KB: ledger-and-account-masters.md#4-4 (incentive per party or per item for one MR ledger, opened from picker pages); crawl (Party Incentive/CREATE shows ledger tabs); careportal:296623#0, jira:MBC-230 (re-checked)
//   - Open question: re-checked KB - careportal:296623 enables 'MR Required?', jira:MBC-230 'MR Incentive'; no doc for the Party Incentive screen flow.
// Expected:
//   - A ledger list; choosing an M.R. opens the party/item incentive grid
// Destructive: yes
// spec-hash: 2b8d1a3a99860a8d
import { test, expect } from '../../lib/fixtures';

test('Master > Party Incentive lists M.R. ledgers to set incentives → in QA Pharma Distribution → set M.R.Master = Yes → A ledger list; choosing an M.R. opens the party/item incentive grid', { tag: ['@TC_CMAS_155', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_155', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['M.R.Master = Yes'] });
  // Precondition: M.R.Master = Yes
  await app.ensureSetting('M.R.Master = Yes', { optionalEnv: true });
  await app.setSetting('M.R.Master = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Party Incentive
  await app.fill('input[placeholder="Type to search"]', 'Party Incentive', { insideModal: true });
  await app.sleep(2);
  // Open Master / Party Incentive
  await app.click('xpath=//p[normalize-space()="Master / Party Incentive"]', { insideModal: true });
  await app.waitText('Party Incentive');
  await app.sleep(2);
  // Ledger (M.R.) list shown
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_MR_1"]]');
  // Select QA_MR_1
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_MR_1"]]', { note: 'Select QA_MR_1' });
  await app.press('Enter');
  await app.sleep(3);
  // Party / item incentive grid opens
  await app.assertText('Incentive');
  await app.assertVisible('xpath=(//div[contains(concat(" ",@class," ")," ag-header-cell ")])[1]');
  await app.screenshot('TC_CMAS_155');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(2);
  });
});
