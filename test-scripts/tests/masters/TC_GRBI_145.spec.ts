// TC_GRBI_145: 'Set Unitwise Sales/Purchase rate?' = No hides Pur. Rate and Sale Rate columns in item multi unit
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, multiunit, masters, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: 2323 = No (stored default F^^^^^T)
//   - Manual steps: Item > Multi Unit
//   - KB: item-and-pricing-masters.md 6.7 (2323 T shows Pur. Rate / Sale Rate columns); registry 2323
// Expected:
//   - No Pur. Rate / Sale Rate columns; with 2323 = Yes both columns appear
// Destructive: yes
// spec-hash: 050904b0ab6541a8
import { test, expect } from '../../lib/fixtures';

test('\'Set Unitwise Sales/Purchase rate?\' = No hides Pur. Rate and Sale Rate columns… → in QA Grocery → No Pur. Rate / Sale Rate columns; with 2323 = Yes both columns appear', { tag: ['@TC_GRBI_145', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_145', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['2323 = No'] });
  // Precondition: 2323 = No
  await app.ensureSetting('2323 = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.setSetting('Set Unitwise Sales/Purchase rate? = No');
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
  await app.fill('#txtProduct', 'QA_Itm145_TMP');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Open the Multi Unit window
  await app.clickText('Multi Unit');
  await app.sleep(2);
  // 2323 = No: no Pur. Rate
  await app.assertNotVisible('xpath=//ngb-modal-window//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Pur. Rate")]');
  // no Sale Rate
  await app.assertNotVisible('xpath=//ngb-modal-window//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Sale Rate")]');
  await app.screenshot('TC_GRBI_145_no');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Set Unitwise Sales/Purchase rate? = Yes');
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
  await app.fill('#txtProduct', 'QA_Itm145_TMP');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Open the Multi Unit window
  await app.clickText('Multi Unit');
  await app.sleep(2);
  // 2323 = Yes: rate columns appear
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Rate")]');
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Sale Rate")]');
  await app.screenshot('TC_GRBI_145_yes');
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
