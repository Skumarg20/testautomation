// TC_GRBI_294: Create scheme opens with F2 and Scheme Type lists the 8 scheme types   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Settings: Sales Promotions (CR 4161, QA Grocery baseline No) = Yes with ensureSetting; the fixture puts it back.
// Screens / selectors: as masters/TC_GRBI_295 (passed 19-Nov-2026): 'Master / Sales Promotions', 'Scheme Management', F2
// 'Create Scheme', select#ddlSchemeType, select#ddlSelectionCriteria, 'Esc Close'. The scheme type names used by the
// specs that select them (295-297) are the sheet's names.
// QUESTION: the title says 8 scheme types, the expected says lookup 1253 has 8 values of which 1 is deleted ('note which
// one is missing'); the spec asserts every offered type is one of the 8, that 7 are offered, and logs the missing one.
// Test data: none (the scheme is closed without saving).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Grocery';
const TYPES = ['Item - Free/Discount', 'Bill Value - Free/Discount', 'Bill Quantity - Free/Discount', 'Combo Offer - Free/Discount',
  'Buy X Get Y Free', 'Rate Wise', 'Barcode/Parameter wise Discount', 'No Scheme'];
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

test('Create scheme opens with F2 and Scheme Type lists the 8 scheme types',
  { tag: ['@TC_GRBI_294', '@p2', '@masters', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_294', createsData: false });
  let mark = 0;

  await test.step('1. Open Master > Sales Promotions', async () => {
    await app.useCompany(CO);
    await app.ensureSetting('Sales Promotions = Yes', { note: 'precondition (put back by the fixture)' });
    await os.home(app);
    await app.hover('#lft-dropdown', { note: 'Side menu' });
    await app.sleep(1);
    await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true, note: 'Menu search: Sales Prom' });
    await app.sleep(2);
    await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Master > Sales Promotions' });
    await app.waitText('Scheme Management');
    await app.sleep(2);
  });

  await test.step('2. Press F2 (or click Create); the Create scheme screen opens', async () => {
    mark = (await getToasts(app.page)).length;
    await app.press('F2', { note: 'F2' });
    await app.waitText('Create Scheme');
    await app.sleep(2);
  });

  await test.step('3. Read the field labels of the header', async () => {
    await app.screenshot('TC_GRBI_294_header');
    for (const l of ['Scheme Name', 'Scheme Type', 'Selection Criteria']) {
      await app.assertVisible(`xpath=//*[self::label or self::span or self::div or self::p][starts-with(normalize-space(text()),"${l}")]`, { note: `field ${l}` });
    }
    await app.assertVisible('#ddlSchemeType', { note: 'Scheme Type box' });
    await app.assertVisible('#ddlSelectionCriteria', { note: 'Selection Criteria box' });
    // the applicability grid: From / To date and time
    const text = app.failed ? '' : await app.page.locator('body').innerText().catch(() => '');
    for (const w of [/from\s*date/i, /to\s*date/i, /from\s*time/i, /to\s*time/i]) expect(text, `the applicability grid has ${w}`).toMatch(w);
  });

  await test.step('4. Open the Scheme Type dropdown and read every option', async () => {
    const opts = app.failed ? [] : (await app.page.locator('#ddlSchemeType').first().evaluate((e) =>
      [...(e as HTMLSelectElement).options].map((o) => o.text.trim()))).filter((t) => t && !/^-*\s*select/i.test(t));
    const missing = TYPES.filter((t) => !opts.some((o) => norm(o) === norm(t)));
    await app.note(`Scheme Type options: ${opts.join(' | ')}; missing of the 8: ${missing.join(' | ') || '(none)'}`);
    expect(opts.filter((o) => !TYPES.some((t) => norm(t) === norm(o))), 'every offered type is one of the 8 types of lookup 1253').toEqual([]);
    expect(opts.length, 'the active types are offered: 8 values, one deleted -> 7').toBe(7);
    expect(missing.length, 'exactly one of the 8 types is missing (the deleted one)').toBe(1);
  });

  await test.step('5. Press Esc and leave without saving', async () => {
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { insideModal: true, note: 'Esc Close' });
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
    await app.sleep(2);
    const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
    expect(said, 'nothing is saved').not.toMatch(/saved successfully/i);
    await os.home(app);
  });
});
