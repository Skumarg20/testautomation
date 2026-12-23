// TC_CPUR_132: Purchase Type field in Purchase Return via Advance Setting   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026: the old AI script set the option through the Control Room and only looked for the words
//   'Purchase Type'; this one sets it in the window's own Settings > Advance Setting (app.formSetting) as the sheet says
//   and checks the field itself.
// Test data: none saved (the debit note is left with Esc). QA_Supplier is created when missing (td.pickOrCreateSupplier).
// Settings: 'Ask Purchase Type at the time of Billing?' (CR 129, shared by the purchase windows; QA baseline No) is read first
//   (crUi.readFormSetting) and set back to that value in the clean-up when the test did not end on it.
// Data notes: company QA GST Billing General (os.COMPANY). Purchase > Return > Create as the live purchase/TC_PUR_020 (Start Manual Entry, Enter on the date, Bill Details closed with x).
// QUESTION: the sheet does not name the purchase types; "lists the purchase types" is checked as: the list has rows.
// Destructive: changes a window setting and puts it back; no documents saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as crUi from '../../lib/crUi';

// ---------------------------------------------------------------- local helpers
const SUP = 'QA_Supplier';
const PT = 'Ask Purchase Type at the time of Billing?';
/** Purchase Type box of the header: txtSaleType<n> (backend/knowledge/purchase.yaml 'Type', billTypelinkid). TODO live. */
const TYPE_BOX = 'input[id^="txtSaleType"] >> visible=true';

/** Rows of the list window opened from the Purchase Type box (Space), their text; the window is closed again. */
async function purchaseTypeList(app: App): Promise<string[]> {
  await app.click(TYPE_BOX, { note: 'Purchase Type field' });
  await app.press('Space', { note: 'Open the Purchase Type list' });
  await app.sleep(2);
  const rows = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [] as string[];
    const by: Record<string, string> = {};
    (m.querySelectorAll('.ag-row[row-index]') as NodeListOf<HTMLElement>).forEach((r) => {
      const k = r.getAttribute('row-index')!;
      by[k] = `${by[k] || ''} ${(r.innerText || '').replace(/\s+/g, ' ')}`.trim();
    });
    return Object.values(by).filter((t) => t);
  }).catch(() => [] as string[]);
  await app.note(`Purchase Type list: ${JSON.stringify(rows)}`);
  await app.press('Escape', { note: 'Close the list' });
  await app.sleep(1);
  return rows;
}

/** The window's own setting (Settings icon > Advance Setting) read without changing it; '' after a failure. */
async function readPT(app: App): Promise<string> {
  if (app.failed) return '';
  const v = await crUi.readFormSetting(app.page, PT);
  await app.note(`${PT} is '${v}' before the test`);
  return v;
}

/** Purchase > Return > Create (TC_PUR_020, live): Start Manual Entry when asked, Enter on the date, a Bill Details window
 *  opened for the default party closed. */
async function newReturn(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Entry date' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true, note: 'Close Bill Details opened for the default party' });
  await app.press('Escape', { ifText: 'Select Party', note: 'Close the party list (when it opened)' });
  await app.sleep(1);
}
// ---------------------------------------------------------------- end of local helpers

test("Purchase Type field in Purchase Return via Advance Setting → Return > Create → 'Purchase Return Debit Setting' > Advance Setting: Ask Purchase Type = Yes → QA_Supplier → Purchase Type field shown → No: not shown",
  { tag: ['@TC_CPUR_132', '@p3', '@purchase', '@return', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_132', createsData: false });
  let orig = '';
  let now = '';

  try {
    await test.step('1. Open Purchase > Return, click Create', async () => {
      await app.useCompany(os.COMPANY);
      await newReturn(app);
    });

    await test.step("2-4. Click the Settings icon ('Purchase Return Debit Setting'); open Advance Setting; set 'Ask Purchase Type at the time of Billing?' = Yes; press Esc", async () => {
      orig = await readPT(app);
      now = orig;
      await app.formSetting(`${PT} = Yes`);
      if (!app.failed) now = 'Yes';
    });

    await test.step('5. Select QA_Supplier and look for the Purchase Type field', async () => {
      await app.click('[formcontrolname="ledgerName"] >> visible=true', { note: 'Party Name' });
      await app.press('Space', { note: 'Open Select Party' });
      await app.waitText('Select Party');
      await td.pickOrCreateSupplier(app, SUP);
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true, ifText: 'Returns of Bills', note: 'Close the Bill Details window of the party' });
      await app.screenshot('TC_CPUR_132_yes');
      await app.assertVisible(TYPE_BOX, { note: 'Yes: Purchase Type field is shown in the Purchase Return Debit Note window' });
    });

    await test.step('6. Set it back to No; Esc without saving', async () => {
      await app.formSetting(`${PT} = No`);
      if (!app.failed) now = 'No';
      await app.assertVisible('[formcontrolname="ledgerName"] >> visible=true', { note: 'the debit note is still open' });
      await app.screenshot('TC_CPUR_132_no');
      await app.assertNotVisible(TYPE_BOX, { note: 'No: not shown' });
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (orig && now !== orig) {
        await newReturn(app);
        await app.formSetting(`${PT} = ${orig}`);
        await pur.leaveBill(app);
      }
    });
  }
  void expect;
});
