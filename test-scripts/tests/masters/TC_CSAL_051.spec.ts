// TC_CSAL_051: Item master 'Calc. on Sale' (Inclusive / Exclusive / Tax on MRP) shows only when tax type is Item Wise   (P2)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run); its selectors (label 'Calc. on Sale' + the select after it) are kept.
// Company: QA GST Billing General (the YAML's use_company; the sheet: any QA trade company works).
// Setting: Control Room 'Calculation type' (CR 4584): Item Wise, then Bill Wise; set with app.setSetting (journaled), so the
// fixture puts the company's own value back after the test, pass or fail.
// Test data: none is saved. 'No item is saved' is checked with the Item List counter 'Total no of items' (before / after).
// QUESTION: the KB has no label list for CR 4584 ('1 / 2 (labels not found)'); 'Item Wise' / 'Bill Wise' are the sheet's words.
// Destructive: changes a Control Room setting (put back); saves nothing.
// Written 16-Dec-2026 from the sheet steps; 28-Dec-2026 setting reached through its Configure window. Live status: artifacts/tracker_2026-12-28/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';

// live 28-Dec-2026 (probe): 'Calculation type' is not a Control Room row of its own; it is the row 'Calculation type' with a
// Configure button, whose window has three fields all labelled 'Calculation Type' (TaxType, purchase, sale - ControlRoomCalculationType).
// The first one is used (the lib picks the first exact label); its options are checked before anything is changed.
const CALC_TYPE = 'Control Room > Calculation type (Configure) > Calculation Type';

const CALC = 'xpath=//label[contains(normalize-space(),"Calc. on Sale")]';
const CALC_SELECT = `${CALC}/following::select[1]`;

/** Item List (Alt+I): the number shown by 'Total no of items: N' (null when it is not shown). */
async function itemCount(app: App): Promise<number | null> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(3);
  const m = /Total no of items\s*:?\s*([\d,]+)/i.exec(await app.page.evaluate(() => document.body.innerText || '').catch(() => ''));
  return m ? os.num(m[1]) : null;
}

/** Item List > Create (F2): the 'Create Item' form. */
async function createForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Esc and close the form without saving. */
async function closeWithoutSaving(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes' });
  await app.sleep(2);
}

test("Item master 'Calc. on Sale' (Inclusive / Exclusive / Tax on MRP) shows only when tax type is Item Wise",
  { tag: ['@TC_CSAL_051', '@p2', '@masters', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_051', createsData: false });
  let countBefore: number | null = null;

  await test.step("1. Open Settings (gear icon) > Control Room > Configure, search the setting by name 'Calculation type', set Item Wise and save (F10)", async () => {
    await app.useCompany(os.COMPANY);
    const r = await cr.readConfigSetting(app.page, 'Calculation type', 'Calculation Type');
    await app.note(`Calculation type window, first 'Calculation Type' field: value ${JSON.stringify(r.value)}, options ${JSON.stringify(r.options)}`);
    expect(r.options.some((o) => /item\s*wise/i.test(o)) && r.options.some((o) => /bill\s*wise/i.test(o)),
      "the 'Calculation type' window offers Item Wise and Bill Wise").toBe(true);
    expect(r.value.trim(), 'the setting has a value now (so it can be put back)').not.toBe('');
    await app.setSetting(`${CALC_TYPE} = Item Wise`);
    await app.assertSetting(`${CALC_TYPE} = Item Wise`);
  });

  await test.step('2. Open Master > Inventory Master > Item > Create', async () => {
    countBefore = await itemCount(app);
    expect(countBefore, "the Item List shows 'Total no of items'").not.toBeNull();
    await createForm(app);
  });

  await test.step("3. Find the field 'Calc. on Sale' and open its dropdown; read the options", async () => {
    await app.assertVisible(CALC, { note: "Item Wise: 'Calc. on Sale' is shown" });
    await app.assertOptions(CALC_SELECT, 'Inclusive | Exclusive | Tax on MRP(Inc.)', { note: 'options Inclusive, Exclusive, Tax on MRP (Inc.) - the app writes it without the space (live 28-Dec-2026)' });
    await app.screenshot('TC_CSAL_051_itemwise');
  });

  await test.step('4. Press Esc and close without saving', async () => {
    await closeWithoutSaving(app);
  });

  await test.step("5. Set Control Room 'Calculation type' = Bill Wise and save", async () => {
    await os.home(app);
    await app.setSetting(`${CALC_TYPE} = Bill Wise`);
    await app.assertSetting(`${CALC_TYPE} = Bill Wise`);
  });

  await test.step("6. Open Master > Inventory Master > Item > Create again and look for 'Calc. on Sale'", async () => {
    await os.home(app);
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    await createForm(app);
    await app.assertNotVisible(CALC, { note: "Bill Wise: 'Calc. on Sale' is not shown" });
    await app.screenshot('TC_CSAL_051_billwise');
    await closeWithoutSaving(app);
    const countAfter = await itemCount(app);
    expect(countAfter, 'no item is saved (same Total no of items)').toBe(countBefore);
    await os.home(app);
  });
});
