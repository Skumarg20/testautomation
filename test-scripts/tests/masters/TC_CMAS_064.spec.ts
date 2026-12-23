// TC_CMAS_064: Item Code Required? = No hides the Item Code field and column   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Pharma Distribution (sheet; crawl value Item Code Required? = No).
// Settings: Item Code Required? (select#ddl1002) is set on the Control Room screen (lib/crUi.screenSet: search, select,
// Esc > Save > OK, read back), not through the quick change: field 1 also holds Item Code Generation (masters/TC_CMAS_063,
// reviewer remark 14-Dec-2026). The original value is put back the same way at the end (sheet step 9).
// Screens: Create Item's Item Code box #txtItemCode (masters/TC_CMAS_063, live 15-Dec-2026). The Item wise Discount
// screen is reached through the side-menu search 'Item wise Discount' (sheet: menu path UNVERIFIED).
// Expected (sheet): Create Item shows no Item Code field; the Item wise Discount grid has no Item Code column.
// Test data: none. Not destructive (a setting is changed and put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';
import * as cr from '../../lib/controlRoom';

const COMPANY = 'QA Pharma Distribution';
const REQ = 'select#ddl1002';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** The visible column headings of the open screen's grid (ag-grid header cells, else html table headings). */
async function headings(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).offsetParent !== null;
    const ag = [...document.querySelectorAll('.ag-header-cell')].filter(vis).map((h) => ((h as HTMLElement).innerText || '').trim());
    const th = [...document.querySelectorAll('table th')].filter(vis).map((h) => ((h as HTMLElement).innerText || '').trim());
    return [...ag, ...th].filter(Boolean);
  }).catch(() => [] as string[]);
}

test('Item Code Required? = No hides the Item Code field and column → QA Pharma Distribution → Item Code Required? = No → Create Item has no Item Code field → Item wise Discount grid has no Item Code column',
  { tag: ['@TC_CMAS_064', '@p3', '@masters', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_064', createsData: false });
  let original = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Pharma Distribution', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2-3. Open Control Room (Settings) and type 'Item Code Required?' in its search box; set Item Code Required? = No and save the Control Room", async () => {
      // the value before the change, read first so it can be put back even when the change fails half way
      halt(app);
      original = (await cr.readSetting(app.page, 'Item Code Required?')).value;
      await app.note(`Item Code Required? was '${original}'`);
      await ui.screenSet(app, REQ, 'No', 'Item Code Required?');
      await app.reload();   // a changed setting shows after a refresh (reviewer, TC_CMAS_065)
      await app.sleep(6);
    });

    await test.step("4-5. Press Alt+I (or Master > Inventory Master > Item); the 'Item List' opens; press F2; 'Create Item' opens", async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('6. Look at Basic Info for an Item Code field', async () => {
      await app.screenshot('TC_CMAS_064_create_item');
      await app.assertVisible('#txtProduct', { note: 'Basic Info is drawn' });
      await app.assertNotVisible('#txtItemCode', { note: 'no Item Code box' });
      await app.assertNotVisible('xpath=//label[normalize-space()="Item Code" or normalize-space()="Item Code*"]', { note: 'no Item Code label' });
    });

    await test.step('7. Press Esc', async () => {
      await os.home(app);
    });

    await test.step('8. Open the Item wise Discount screen and read the grid column headings', async () => {
      // QUESTION: the menu path of the Item wise Discount screen is UNVERIFIED (sheet); the side-menu search is used
      await app.hover('#lft-dropdown', { note: 'Side menu' });
      await app.sleep(1);
      await app.fill('input[placeholder="Type to search"]', 'Item wise Discount', { insideModal: true, note: 'Menu search: Item wise Discount' });
      await app.sleep(1.5);
      await app.click('xpath=(//p[contains(translate(normalize-space(),"ITEMWISDCOUN","itemwisdcoun"),"item wise discount")])[1]', { insideModal: true, note: 'Item wise Discount' });
      await app.sleep(4);
      await app.screenshot('TC_CMAS_064_item_wise_discount');
      halt(app);
      const h = await headings(app);
      await app.note(`Item wise Discount headings: ${h.join(' | ')}`);
      expect(h.length, 'the Item wise Discount grid shows its column headings').toBeGreaterThan(0);
      expect(h.filter((x) => /^item\s*code\b/i.test(x)), 'the Item wise Discount grid has no Item Code column').toEqual([]);
      await os.home(app);
    });
  } finally {
    await test.step('9. Restore the original value', async () => {
      await app.cleanup(async () => {
        await os.home(app);
        if (original && original.toLowerCase() !== 'no') await ui.screenSet(app, REQ, original, 'Item Code Required?');
      });
    });
  }
});
