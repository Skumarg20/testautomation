// TC_GRBI_297: Barcode/Parameter wise Discount offers Barcode and Sr. No.; No Scheme offers Item and Barcode   (P3; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): its checks did not compare the full option lists.
// Settings: Sales Promotions (CR 4161, QA Grocery baseline No) = Yes with ensureSetting; the fixture puts it back.
// Screens / selectors: as masters/TC_GRBI_295 (passed 19-Nov-2026): side-menu search 'Sales Prom' > 'Master / Sales
// Promotions', 'Scheme Management', F2 'Create Scheme', select#ddlSchemeType, select#ddlSelectionCriteria, 'Esc Close'.
// Test data: none (the scheme is closed without saving).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Grocery';

async function salesPromotions(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true, note: 'Menu search: Sales Prom' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Master > Sales Promotions' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

/** The options of Selection Criteria (the empty / 'Select' placeholder left out). */
async function criteria(app: App): Promise<string[]> {
  if (app.failed) return [];
  // a native <select>: its options are read without opening it (Escape on an open list would reach the screen's Esc Close)
  await app.assertVisible('#ddlSelectionCriteria', { note: 'Selection Criteria' });
  const opts = await app.page.locator('#ddlSelectionCriteria').first().evaluate((e) =>
    [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).filter((t) => t && !/^-*\s*select/i.test(t)));
  await app.note(`Selection Criteria: ${opts.join(' | ')}`);
  return opts;
}

test('Barcode/Parameter wise Discount offers Barcode and Sr. No.; No Scheme offers Item and Barcode',
  { tag: ['@TC_GRBI_297', '@p3', '@masters', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_297', createsData: false });
  let mark = 0;

  await test.step('1. Open Master > Sales Promotions', async () => {
    await app.useCompany(CO);
    await app.ensureSetting('Sales Promotions = Yes', { note: 'precondition (put back by the fixture)' });
    await salesPromotions(app);
  });

  await test.step('2. Press F2 (or click Create); the Create scheme screen opens', async () => {
    mark = (await getToasts(app.page)).length;
    await app.press('F2', { note: 'F2 Create' });
    await app.waitText('Create Scheme');
    await app.sleep(2);
  });

  await test.step('3. Scheme Type: select Barcode/Parameter wise Discount', async () => {
    await app.select('#ddlSchemeType', 'Barcode/Parameter wise Discount');
    await app.sleep(2);
  });

  await test.step('4. Open Selection Criteria and read the options', async () => {
    const got = await criteria(app);
    await app.screenshot('TC_GRBI_297_barcode');
    expect([...got].sort(), 'Barcode/Parameter wise Discount: Barcode, Sr. No. (and nothing else)').toEqual(['Barcode', 'Sr. No.'].sort());
  });

  await test.step('5. Scheme Type: select No Scheme', async () => {
    await app.select('#ddlSchemeType', 'No Scheme');
    await app.sleep(2);
  });

  await test.step('6. Open Selection Criteria and read the options', async () => {
    const got = await criteria(app);
    await app.screenshot('TC_GRBI_297_noscheme');
    expect([...got].sort(), 'No Scheme: Item, Barcode (and nothing else)').toEqual(['Item', 'Barcode'].sort());
  });

  await test.step('7. Esc without saving', async () => {
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { insideModal: true, note: 'Esc Close' });
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
    await app.sleep(2);
    const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
    expect(said, 'nothing is saved').not.toMatch(/saved successfully/i);
    await os.home(app);
  });
});
