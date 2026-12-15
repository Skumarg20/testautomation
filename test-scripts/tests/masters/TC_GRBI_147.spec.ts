// TC_GRBI_147: Multi unit of an item already used in bills is protected from changing conversion
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, multiunit, masters, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: item BISCUIT PCS / BOX 12 with a saved sale bill
//   - Manual steps: Item > Edit -> Multi Unit -> change BOX quantity 12 to 24
//   - KB: item-and-pricing-masters.md 6.7 (modal receives isMultiUnitItemUsed from createitem.component.ts:2674)
//   - Open question: is the conversion cell locked or is a warning shown when isMultiUnitItemUsed? Re-check 2026-11-17: no KB source (careportal:303144 lists the multi unit options only).
// Expected:
//   - Conversion of a used unit cannot be changed (locked or warned); record message
// Destructive: yes
// spec-hash: 60cb5e799da730df
import { test, expect } from '../../lib/fixtures';

test('Multi unit of an item already used in bills is protected from changing conversi… → in QA Grocery → Conversion of a used unit cannot be changed (locked or warned); recor…', { tag: ['@TC_GRBI_147', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_147', createsData: false });
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'BISCUIT');
  await app.sleep(3);
  // Select BISCUIT
  await app.click('xpath=//div[contains(@class,"ag-row")][@row-index="0"]', { note: 'Select BISCUIT' });
  // Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // Saved conversion 12
  await app.assertValue('#txtunitConversion', '12');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  await app.press('2');
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.screenshot('TC_GRBI_147_msg');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'BISCUIT');
  await app.sleep(3);
  await app.click('xpath=//div[contains(@class,"ag-row")][@row-index="0"]');
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // Conversion stays 12
  await app.assertValue('#txtunitConversion', '12');
  await app.screenshot('TC_GRBI_147');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
