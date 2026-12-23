// TC_CMAS_063: Item Code Generation = Auto fills the item code; Self leaves it to the user
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Item Code Required? = Item code; Item Code Generation: = Auto, then Self (chemist Auto, pharma Self)
//   - Manual steps: Item -> Create and look at the Item Code field
//   - KB: settings crawl; control-room-registry.md part-2 (1 Item Code Required?)
// Expected:
//   - Auto: the code is pre-filled; Self: the code is empty and typed by the user
// Destructive: yes
// spec-hash: 9cd913fd57b41fa3
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';

// Reviewer remark (TestCase_withRemark (1)(Item).csv, 14-Dec-2026): "Taking wrong setting while automate. Taking Item code
// required setting instead of Item code Generation". Both are one Control Room setting (field 1: Required = index 6,
// Generation = index 5, and 'No' and 'Self' are both 'N'); the quick (API) change of Generation also changed Required.
// Generation is now changed on the Control Room screen (select#ddl1003, by its own row), Required is checked to stay
// 'Item code', and Generation is put back on the screen at the end.
const GEN = 'select#ddl1003';
const REQ = 'select#ddl1002';
async function generation(app: App, value: string): Promise<string> {
  await ui.openControlRoom(app);
  await ui.search(app, 'Item Code');
  const before = await ui.shown(app.page, GEN);
  if (before !== value) {
    await app.select(GEN, value, { note: `Item Code Generation: = ${value} (on the screen)` });
    await app.sleep(1);
    await ui.escSave(app);
    await ui.openControlRoom(app);
    await ui.search(app, 'Item Code');
  }
  expect(await ui.shown(app.page, GEN), 'Item Code Generation: saved').toBe(value);
  expect(await ui.shown(app.page, REQ), 'Item Code Required? stays Item code').toBe('Item code');
  await app.press('Escape');
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  await app.sleep(2);
  return before;
}

test('Item Code Generation = Auto fills the item code; Self leaves it to the user → in QA Chemist → Auto: the code is pre-filled; Self: the code is empty and typed by th…', { tag: ['@TC_CMAS_063', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_063', createsData: true });
  await app.useCompany('QA Chemist');
  await app.ensureSetting('Item Code Required? = Item code');
  const original = await generation(app, 'Auto');
  try {
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Auto: Item Code pre-filled (not flagged empty)
  await app.assertNotVisible('xpath=//input[@id="txtItemCode"][contains(@class,"ng-invalid")]');
  // Item Code pre-filled with the next code
  await app.readValue('#txtItemCode', 'icauto');
  await app.screenshot('TC_CMAS_063_auto');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+h');
  await app.sleep(2);
  await generation(app, 'Self');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Self: Item Code empty
  await app.assertValue('#txtItemCode', '');
  // Type the item code
  await app.fill('#txtItemCode', 'QA_IC_063');
  // Product
  await app.fill('#txtProduct', 'QA_Itm063_TMP');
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
  // HSN/SAC (live 15-Dec-2026: in QA Chemist Enter from Unit goes to Unit-2 / Unit in Decimal, not HSN: click HSN)
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take 12345678
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  // Tax Category (live 15-Dec-2026: typing 'GST Sale - 12%' key by key picked 'GST-StockTrf -Out (Exempt)'). Which GST
  // category it is does not matter for this case (Item Code): Space opens the list, Enter takes one (as TC_CHEM_184).
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'tax_category');
  if (!app.failed) expect.soft(tax, 'a GST tax category is chosen').toMatch(/^GST/);
  // Cursor on Company
  await app.assertVisible('#txtcompName:focus');
  // Company: Others (live 15-Dec-2026: typing 'Oth' took QA_Agency). Space opens Select Agency: search Others, take it.
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: opening stock question
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm063');
  await app.sleep(3);
  // Saved with the typed item code
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]');
  await app.screenshot('TC_CMAS_063');
  await app.cleanup(async () => {
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm063_TMP');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
  } finally {
    // put Generation back on the screen (not through the quick change, see above). After a failed step the App runs
    // no more steps (live 15-Dec-2026), so the screen cannot be reached: then it is only reported.
    if (app.failed) {
      if (original !== 'Self') console.log(`  NOT PUT BACK: QA Chemist Item Code Generation: is Self, was ${original}`);
    } else {
      await generation(app, original);
    }
  }
});
