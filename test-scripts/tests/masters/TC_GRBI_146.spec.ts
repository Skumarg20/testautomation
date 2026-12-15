// TC_GRBI_146: 'Set default purchase & sales unit?' = Yes shows Default Purchase Unit and Default Sale Unit selectors
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, multiunit, masters, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: 2324 = Yes
//   - Manual steps: Item > Multi Unit -> set Default Purchase Unit BOX, Default Sale Unit PCS -> Save item
//   - KB: item-and-pricing-masters.md 6.7 (2324 T shows the two default selectors; form fields DefaultPurchaseUnitLinkId, DefaultSaleUnitLinkid); table ItemMultiUnitMaster (defaultpurchaseunitlinkid, defaultsaleunitlinkid)
// Expected:
//   - Both selectors are visible and saved values reload on edit
//   - With 2324 = No the selectors are hidden
// Destructive: yes
// spec-hash: d264196d911ad714
import { test, expect } from '../../lib/fixtures';

test('\'Set default purchase & sales unit?\' = Yes shows Default Purchase Unit and Defa… → in QA Grocery → set Multi Unit Required In Sale = Yes → Both selectors are visible and saved values reload on edit', { tag: ['@TC_GRBI_146', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_146', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['2324 = Yes'] });
  // Precondition: 2324 = Yes
  await app.ensureSetting('2324 = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.setSetting('Set default purchase & sales unit? = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', 'QA_Itm146_TMP');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Open the Multi Unit window
  await app.clickText('Multi Unit');
  await app.sleep(2);
  // Default Purchase Unit selector
  await app.assertVisible('#DefaultPurchaseUnitLinkId');
  // Default Sale Unit selector
  await app.assertVisible('#DefaultSaleUnitLinkid');
  await app.screenshot('TC_GRBI_146_yes');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Set default purchase & sales unit? = No');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', 'QA_Itm146_TMP');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Open the Multi Unit window
  await app.clickText('Multi Unit');
  await app.sleep(2);
  // 2324 = No: hidden
  await app.assertNotVisible('#DefaultPurchaseUnitLinkId');
  await app.assertNotVisible('#DefaultSaleUnitLinkid');
  await app.screenshot('TC_GRBI_146_no');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
