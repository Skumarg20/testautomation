// TC_GARM_040: Manual parameter (Style) takes free text at purchase and does not create a master value   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script before).
// Company: QA Garment ('Parameters wise Inventory' is on in this company; not touched).
// Test data the script makes itself: a NEW supplier (QA_Supp_GARM_040_<time>, created from 'Select Party') and a fresh
// Invoice No. (G040-<time>, in place of QA-PM2). The item is QA_Shirt of group QA_Garment (Style = Manual).
// 'rates' of step 3: P.Rate 200, MRP 350 (the values of TC_GARM_038 / lib/barcodeSteps.garmentPurchase).
// Selectors: the 'Selected Product' window was never recorded on the purchase side (rows / boxes as
// lib/barcodeSteps.garmentPurchase; the Style box by its id). TODO live. Multi Group list and edit as masters/TC_GARM_013
// (side-menu search) and the list pencil Grideditbtn (masters/TC_CHEM_124); the parameter grid columns S.NO, Parameter
// Name, Input Method, Barcode Linked, Predefined Value, Action (system-kb master.md item-17, masters/TC_GARM_012).
// Destructive: saves a purchase bill in QA Garment; it is deleted at the end. The Multi Group is only opened, not saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as vs from '../../lib/variantSteps';

const SHIRT = 'QA_Shirt';
const GROUP = 'QA_Garment';
const STYLE = 'Silk';
// live 18-Dec-2026: QA_Shirt's group QA_Garment has Design (Manual), Color, Size: the sheet's 'Style' (precondition
// 'Design/Style = Manual' in TC_GARM_044-051) is the Design parameter
const STYLE_PARAM = 'Design';

/** Side-menu search (masters/TC_GARM_013): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(1.5);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

test('Manual parameter (Style) takes free text at purchase and does not create a master value',
  { tag: ['@TC_GARM_040', '@p2', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_040', createsData: true });
  const supplier = os.freshName('QA_Supp_GARM_040');
  const inv = os.freshName('G040').replace('_', '-');
  let saved = false;

  try {
    await app.useCompany('QA Garment');

    await test.step('1. Open Purchase > Bill (+), supplier QA_Supplier, Invoice No QA-PM2', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, inv);
    });

    await test.step('2. Product Enter, pick the QA_Garment item, Enter', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      // live 18-Dec-2026 (run 1 + probe P7): the variant window is titled with the item name and is a grid
      await vs.waitVariantWindow(app, SHIRT);
    });

    await test.step('3. Size S, Color Black, Style: type Silk, Qty 10, rates', async () => {
      await vs.variantRows(app, [{ design: STYLE, color: 'Black', size: 'S', qty: 10, rate: 200, mrp: 350 }]);
      const rows = await vs.readVariantRows(app);
      expect(rows[0]?.[STYLE_PARAM], `${STYLE_PARAM} (Style) takes the free text ${STYLE}`).toBe(STYLE);
    });

    await test.step('4. Click Save in the window, then F10 / End to save the bill', async () => {
      await vs.variantOk(app);
      await app.screenshot('TC_GARM_040_bill');
      // TODO live: the parameter details of the line (right-side panel) show the Style typed
      await app.assertVisible(`xpath=(//*[normalize-space(text())="${STYLE}"][not(ancestor::ngb-modal-window)])[1]`, { note: `Style ${STYLE} on the variant` });
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('5. Open Master > Inventory Master > Multi Group > Edit QA_Garment and look at the Style row', async () => {
      await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
      await app.waitText('Multi Group');
      await app.fill('input[placeholder="Search here.."]', GROUP, { optional: true });
      await app.sleep(2.5);
      const groupRow = `//div[@role="row"][.//div[normalize-space()="${GROUP}"]]`;
      await app.click(`xpath=${groupRow}`, { note: GROUP });
      await app.click(`xpath=${groupRow}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${GROUP}` });
      await app.waitText('Parameter Name');
      await app.sleep(2);
      await app.screenshot('TC_GARM_040_group');
      const styleRow = `xpath=(//*[self::tr or @role="row"][.//*[normalize-space(text())="${STYLE_PARAM}"]])[1]`;
      await app.assertVisible(styleRow, { note: `${STYLE_PARAM} (Style) row of the group` });
      const text = (await app.page.locator(styleRow).first().innerText()).replace(/\s+/g, ' ');
      await app.note(`Style row: ${text}`);
      expect(text, 'Style is a Manual parameter').toMatch(/Manual/i);
      expect(text, `the purchase did not add ${STYLE} to the Style row`).not.toContain(STYLE);
      // no Predefined Value on the Style row: its text is only S.NO, name, Manual, barcode-linked flag
      expect(text.replace(/\b\d+\b/g, '').replace(/Style|Design|Manual|Yes|No/gi, '').trim(), 'QA_Garment Style row still has no predefined values').toBe('');
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave the group without saving' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
