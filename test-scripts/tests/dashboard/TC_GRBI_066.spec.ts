// TC_GRBI_066: Dashboard 'rate change' link opens Revise Mrp On Tax Change page
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: dashboard   Priority: p2
// Tags: trade:grocery, trade:billing, mrp, gst, passed
// Preconditions:
//   - Data: at least one HSN whose GST changed (HSN category change history)
//   - Manual steps: Dashboard -> click the Revise MRP / rate change link
//   - KB: locking-format-merge-gst.md 5.1 (route /other/Revised-Mrp-On-Tax-Charge, opened by dashboard.component.ts:2658-2660 rateChange; no menu row); margsetup.md revisemrpontaxcharge
//   - No HSN tax change in this company: the dashboard link is not shown, the page is opened by its route
// Expected:
//   - Page 'Revise Mrp On Tax Change' with MRP Round Off (NO, Round Down, Round Up, Auto Round Off), 'Apply Sale Rate to All HSNs' with a rate selector, Apply
//   - Table columns Sr No., HSN, Old Tax(%), New Tax(%), Change MRP, Change Sale Rate; buttons MRP History, Back, F10 Save
// spec-hash: bd085e10d7683d49
import { test, expect } from '../../lib/fixtures';

test('Dashboard \'rate change\' link opens Revise Mrp On Tax Change page → in QA GST Grocery → go to /other/Revised-Mrp-On-Tax-Charge → Page \'Revise Mrp On Tax Change\' with MRP Round Off (NO, Round Down, R…', { tag: ['@TC_GRBI_066', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_066', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.sleep(3);
  // Dashboard tab
  await app.click('xpath=//a[contains(@class,"nav-link")][normalize-space()="Dashboard"]');
  await app.sleep(4);
  // No rate-change / Revise MRP link on this company's dashboard (no HSN tax change yet)
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Revise MRP") or contains(normalize-space(text()),"Rate Change")]');
  // Open the page by its route (the link only appears with HSN tax-change data)
  await app.goto('/other/Revised-Mrp-On-Tax-Charge');
  await app.waitText('Revise Mrp On Tax Change');
  // New MRP formula shown
  await app.assertText('((100 + New Tax%) / (100 + Old tax %)) X Old MRP');
  // MRP Round Off options
  await app.assertOptions('xpath=//app-revisemrpontaxcharge//select[1]', 'NO | Round Down | Round Up | Auto Round Off');
  await app.assertText('Apply Sale Rate to All HSNs');
  // Rate selector
  await app.assertOptions('xpath=(//app-revisemrpontaxcharge//select)[2]', 'Rate A | Rate B | Rate C | Rate D | Rate E | Rate F | Rate G | Rate H');
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//button[normalize-space()="Apply"]');
  // Column Sr No.
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//th[normalize-space()="Sr No."]');
  // Column HSN
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//th[normalize-space()="HSN"]');
  // Column Old Tax(%)
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//th[normalize-space()="Old Tax(%)"]');
  // Column New Tax(%)
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//th[normalize-space()="New Tax(%)"]');
  // Column Change MRP
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//th[normalize-space()="Change MRP"]');
  // Tick Apply Sale Rate to All HSNs
  await app.click('xpath=(//app-revisemrpontaxcharge//input[@type="checkbox"])[1]');
  await app.sleep(1);
  // Column Change Sale Rate appears
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//th[normalize-space()="Change Sale Rate"]');
  // Untick it again
  await app.click('xpath=(//app-revisemrpontaxcharge//input[@type="checkbox"])[1]');
  // Button MRP History
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//*[self::button or self::a][contains(normalize-space(),"MRP History")]');
  // Button Back
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//*[self::button or self::a][contains(normalize-space(),"Back")]');
  // Button Save
  await app.assertVisible('xpath=//app-revisemrpontaxcharge//*[self::button or self::a][contains(normalize-space(),"Save")]');
  await app.screenshot('TC_GRBI_066');
  // Back
  await app.click('xpath=//app-revisemrpontaxcharge//*[self::button or self::a][contains(normalize-space(),"Back")]');
  await app.sleep(3);
});
