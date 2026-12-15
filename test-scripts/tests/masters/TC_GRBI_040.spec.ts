// TC_GRBI_040: Item master: Purchase Rate above M.R.P shows 'PRate should be less than or equal to M.R.P.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, mrp, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: CR 4124 = 2 (default) or CR 4163 = F
//   - Manual steps: Masters > Item -> Create -> M.R.P 100 -> P.Rate 110
//   - KB: createitem.component.ts:2238-2251 (prate check when BillingrategreaterthenMRP == 2 || MRPonpurchase == 'F')
// Expected:
//   - Field error 'PRate should be less than or equal to M.R.P.'; save is not allowed while the error shows
// Destructive: yes
// spec-hash: 15cbf5626c71faf2
import { test, expect } from '../../lib/fixtures';

test('Item master: Purchase Rate above M.R.P shows \'PRate should be less than or equa… → in QA GST Grocery → pick QA_Itm_0040 → save → Field error \'PRate should be less than or equal to M.R.P.\'; save is n…', { tag: ['@TC_GRBI_040', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_040', createsData: true });
  await app.useCompany('QA GST Grocery', { preconds: ['CR 4124 = 2'] });
  // Precondition: CR 4124 = 2
  await app.ensureSetting('CR 4124 = 2', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm_0040');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // PCS
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // HSN/SAC
  await app.click('#hsn');
  await app.sleep(1);
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take 12345678
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  // Tax Category: GST Sale - 12%
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  // Company: Others
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click('#txtmrp');
  await app.press('Control+a');
  // M.R.P 100
  await app.fill('#txtmrp', '100');
  await app.press('Tab');
  await app.click('#txtprate');
  await app.press('Control+a');
  // P.Rate 110
  await app.fill('#txtprate', '110');
  await app.press('Tab');
  await app.waitText('PRate should be less than or equal to M.R.P.');
  // Try save
  await app.press('F10');
  await app.sleep(3);
  // Not saved
  await app.assertNoText('Do you want to add item Opening');
  await app.assertVisible('#txtprate');
  await app.screenshot('TC_GRBI_040');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Item list
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    // Search
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0040');
    await app.sleep(3);
    // (YAML value, not used by click: Click the row)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0040"]]', { optional: true });
    // (YAML value, not used by click: Delete (clean-up))
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0040"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
