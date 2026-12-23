// TC_DASH_012: Net Sale equals the Sale Register total for the same range (MB-024396, #0bf8d367, #58aa7aec). NEEDS DECISION: Net Sale is net of GST,...
// Source YAML: test-cases/library/dashboard.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: dashboard   Priority: p2
// Tags: imported, unverified, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/dashboard.md DB-12
//   - Scenario: Net Sale equals the Sale Register total for the same range (MB-024396, #0bf8d367, #58aa7aec). NEEDS DECISION: Net Sale is net of GST, the register includes it (see spec).
// Expected:
//   - After Refresh Dashboard, Net Sale (Last 30 Days) equals the Sales - Register(All) net (Credit - Debit) for the same period; both are without GST (taxable value)
// spec-hash: 5f583a9952cee44c
import { test, expect } from '../../lib/fixtures';

test('Net Sale equals the Sale Register total for the same range (MB-024396, #0bf8d36… → in QA GST Billing General → After Refresh Dashboard, Net Sale (Last 30 Days) equals the Sales - R…', { tag: ['@TC_DASH_012', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_012', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(4);
  // Dashboard tab
  await app.click('xpath=//*[@role="tab" or contains(@class,"nav-link")][normalize-space()="Dashboard"]');
  await app.sleep(4);
  // Refresh Dashboard (otherwise it shows the last sync)
  await app.click('xpath=//button[@title="Refresh Dashboard"]');
  await app.sleep(15);
  // Synced today
  await app.assertText('Last Sync : {today}');
  // Range: Last 30 Days
  await app.assertVisible('xpath=//*[normalize-space()="Last 30 Days"]');
  // Net Sale: ₹<value> from ₹<previous period>
  await app.readValue('xpath=//div[contains(@class,"nd-chart")][.//div[contains(@class,"title")][normalize-space(text())="Net Sale"]]//h4', 'ns');
  await app.screenshot('TC_DASH_012_dash');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Register
  await app.fill('input[placeholder="Type to search"]', 'Register', { insideModal: true });
  await app.sleep(2);
  // Open Inventory Report / Sales Reports / Sales - Register(All)
  await app.click('xpath=//p[normalize-space()="Inventory Report / Sales Reports / Sales - Register(All)"]', { insideModal: true });
  await app.waitText('Monthly Balance');
  await app.sleep(3);
  // No October sales (so Last 30 Days = November here)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="October"]]//div[@col-id="Credit"][normalize-space()=""]');
  // Register November net (taxable, without GST) = dashboard Net Sale
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="November"]]//div[@col-id="Monthly"][starts-with(translate(normalize-space(.),",",""), concat(substring-before(substring-after("{ctx.ns}","₹")," from"), " "))]');
  await app.screenshot('TC_DASH_012');
  await app.press('Alt+h');
  await app.sleep(2);
});
