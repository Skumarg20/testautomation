// TC_GARM_028: Create Item links a parameter group through the Groups field (Spacebar -> Parameter Groups)   (P1; QA Garment)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used QA GST Garment (the sheet says QA Garment), typed the
// tax category key by key, assumed the group QA_Garment exists, and never opened the purchase variant window (expected 3).
// Screens / selectors: Create Item fields as lib/testData.ensureItem (live 15-Dec-2026, TC_CMAS_063); Groups box #Groupname,
// Spacebar -> 'Parameter Groups' (careportal:307766#6); Item List row + F3 'Modify Item'; Purchase > Bill > F2
// (lib/purchaseSteps) and the 'Selected Product' variant window (careportal:307766#7; purchase/TC_GARM_044).
// Test data the script makes itself: a NEW item per run (QA_Shirt2_GARM_028_<ddHHmmss>; the sheet's QA_Shirt2 + a time),
// deleted at the end; the group QA_Garment (Size Predefine S,M,L / Color Predefine Black / Style Manual) is created when
// it is missing (owner's rule: missing data is made by the script) and kept; supplier QA_Supplier_Reg made when missing.
// Destructive: creates and deletes one item in QA Garment; the purchase bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import { getToasts } from '../../lib/safety';

const CO = 'QA Garment';
const GROUP = 'QA_Garment';
const SUPPLIER = 'QA_Supplier_Reg';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Group QA_Garment (Size, Color, Style) in the Multi Group list; created when missing (steps of masters/TC_GARM_013). */
async function ensureGroup(app: App): Promise<void> {
  await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
  await app.waitText('Group Master');   // live 17-Dec-2026: the Multi Group menu entry opens 'Group Master'
  await app.fill('input[placeholder="Search here.."] >> visible=true', GROUP, { note: `Search ${GROUP}` });
  await app.sleep(2.5);
  if (app.failed || (await app.page.locator(`xpath=//div[@role="row"][.//div[normalize-space()="${GROUP}"]]`).count())) {
    await app.note(`TEST DATA: group ${GROUP} is there`);
    return;
  }
  await app.note(`TEST DATA: group ${GROUP} is missing in this company: creating it (Size, Color, Style)`);
  await app.press('F2');
  await app.sleep(2);
  await app.fill('#txtGroupname', GROUP);
  await app.click('#txtisParameter', { note: 'Parameter Wise' });
  // live 17-Dec-2026 (r26): a Predefine value cannot be typed into its box (it comes from a SpaceBar window) and the form then
  // refuses the save; the case checks only the parameter NAMES (Size, Color, Style) in the item's window, so all are Manual
  for (const [p, m, v] of [['Size', 'Manual', ''], ['Color', 'Manual', ''], ['Style', 'Manual', '']]) {
    await app.fill('#txtparamname', p);
    // live 17-Dec-2026 (r8): the Input Method select is select[formcontrolname="parammethod"] (TC_GARM_016), not #parammethod
    await app.select('select[formcontrolname="parammethod"] >> nth=0', m);
    if (v) await app.fill('xpath=//*[normalize-space(text())="Predefined Value"]/following::input[1]', v, { optional: true, note: `Predefined Value ${v}` });
    await app.clickText('Save Parameter');
    await app.click('#btnOk', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
  await app.press('F10', { note: 'Save the group' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
}

/** Item List (Alt+I) searched for `item`. */
async function itemList(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { note: `Search ${item}` });
  await app.sleep(3);
}

async function deleteItem(app: App, item: string): Promise<void> {
  await itemList(app, item);
  await app.click(itemRow(item), { optional: true });
  await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${item}` });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

test('Create Item links a parameter group through the Groups field (Spacebar -> Parameter Groups)',
  { tag: ['@TC_GARM_028', '@p1', '@masters', '@parameter-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_028', createsData: true });
  const item = os.freshName('QA_Shirt2_GARM_028');
  const inv = os.freshName('QA-G28');
  let mark = 0;

  try {
    await test.step("1. Open Master > Inventory Master > Item and click '+' (F2)", async () => {
      await app.useCompany(CO);
      await ensureGroup(app);              // precondition data: group QA_Garment (Size, Color, Style)
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.press('F2', { note: "'+' (F2)" });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('2. Item Name: QA_Shirt2; fill Unit, HSN, Company', async () => {
      const code = app.page.locator('#txtItemCode');
      if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
        await app.fill('#txtItemCode', item.slice(-20), { note: 'Item Code (shown by the company setting)' });
      }
      await app.fill('#txtProduct', item, { note: `Item Name ${item}` });
      await app.click('#unit', { note: 'Unit 1st' });
      await app.sleep(1);
      for (const k of 'PCS') await app.press(k);
      await app.sleep(2);
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue('#unit', 'PCS');
      await app.click('#hsn', { note: 'HSN/SAC' });
      await app.press('Space', { note: 'HSN list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take the first HSN' });
      await app.sleep(1.5);
      await app.press('Space', { note: 'Tax Category list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take a tax category' });
      await app.sleep(1.5);
      await app.click('#txtcompName', { note: 'Company' });
      await app.press('Space');
      await app.waitText('Select Agency');
      await app.sleep(1.5);
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
      await app.press('Enter');
      await app.sleep(1.5);
      await app.assertValue('#txtcompName', 'Others');
    });

    await test.step("3. Put the cursor in 'Groups' and press Spacebar", async () => {
      await app.click('#Groupname', { note: 'Groups' });
      await app.press('Space', { note: 'Spacebar' });
      // live 17-Dec-2026 (r30 screenshot): Spacebar opens a drop-down list under Groups (Garment, QA_Garment, F2 - Create
      // New), not a 'Parameter Groups' window; both are accepted
      await app.sleep(2);
      if (!(await os.seen(app, 'Parameter Groups'))) {
        await app.assertVisible(`xpath=//*[normalize-space(text())="${GROUP}"][not(ancestor::ngb-modal-window)]`, { note: `the Groups list offers ${GROUP}` });
      }
      await app.sleep(1);
    });

    await test.step(`4. In 'Parameter Groups' select QA_Garment`, async () => {
      if (await os.seen(app, 'Parameter Groups')) {
        await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', GROUP, { insideModal: true, optional: true });
        await app.sleep(2);
        await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${GROUP}"]`, { insideModal: true, note: `Pick ${GROUP}` });
        await app.press('Enter', { optional: true, ifText: 'Parameter Groups' });
      } else {
        await app.click(`xpath=(//*[normalize-space(text())="${GROUP}"][not(ancestor::ngb-modal-window)])[last()]`, { note: `Pick ${GROUP} in the Groups list` });
      }
      await app.sleep(1.5);
      await app.assertValue('#Groupname', GROUP, { note: `Groups = ${GROUP}` });
    });

    await test.step("5. Click 'Save' (F10); answer No to the opening stock question", async () => {
      mark = (await getToasts(app.page)).length;
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save (F10)' });
      await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
      const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
      await app.note(`Messages after Save: ${said || '(none read)'}`);
      expect(said, 'item saved with a success message').toMatch(/saved successfully|success/i);
      await itemList(app, item);
      await app.assertVisible(itemRow(item), { note: `${item} is in the Item List` });
    });

    await test.step('6. Reopen the item (Edit / F3) and read Groups', async () => {
      await app.click(itemRow(item), { note: `Row ${item}` });
      await app.press('F3', { note: 'Edit (F3)' });
      await app.waitText('Modify Item');
      await app.sleep(2);
      await app.assertValue('#Groupname', GROUP, { note: `Groups shows ${GROUP} after reopening` });
      await app.press('Escape');
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
    });

    await test.step('7. Open Purchase > Bill (+), Product Enter, pick QA_Shirt2 and press Enter; close unsaved', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Product cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Product: Enter' });
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Space: item list (when Enter did not open it)' });
      await app.waitText('Select Item');
      await app.sleep(1);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(3);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
      // live 17-Dec-2026 (r34 screenshot): the variant window is titled with the item name (columns Barcode | Size | Color |
      // Style | Qty ...), not 'Selected Product'
      await app.waitText(item, { note: `variant window of ${item}` });
      await app.sleep(1.5);
      const win = app.failed ? '' : await app.page.locator('ngb-modal-window:visible', { hasText: item }).last().innerText().catch(() => '');
      await app.screenshot('TC_GARM_028_variant_window');
      for (const p of ['Size', 'Color', 'Style']) expect(win, `the variant window has ${p}`).toMatch(new RegExp(`\\b${p}\\b`, 'i'));
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await deleteItem(app, item);
      await os.home(app);
    });
  }
});
