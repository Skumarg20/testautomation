// TC_CSAL_150: Bill Direct print After Save = Yes skips the print window after saving   (P3)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Steps reused: credit sale bill of lib/outstandingSteps (new party, QA_Item_Exempt, F10, Mode Of Payment SAVE,
// 'Sale Bill Saved Successfully'; live-verified); the Print window = 'Select Format' with select#format
// (lib/invoiceTemplateSteps). Control Room 'Bill Direct print After Save' (select#ddl4105, CR 4105) is set by the test
// and put back by the fixture.
// How 'the browser print dialog opens' is seen: window.print is replaced (in the page and in every frame made later) by
// a counter, so a direct print is counted instead of opening the native dialog (which would block the run).
// Test data the script makes itself: a NEW party per run (QA_Party_150_<time>) and two credit sale bills (100.00 each),
// deleted at the end.
// Destructive: creates a party and two bills, deleted again.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Frame, Page } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const M = 'ngb-modal-window';
const SETTING = 'Bill Direct print After Save';
const STUB_PRINT = `(() => { try { const w = window; const top = w.top || w; if (!w.__mbOrigPrint) w.__mbOrigPrint = w.print; w.print = () => { top.__mbPrints = (top.__mbPrints || 0) + 1; }; } catch (e) {} })()`;
const UNSTUB_PRINT = `(() => { try { if (window.__mbOrigPrint) { window.print = window.__mbOrigPrint; delete window.__mbOrigPrint; } } catch (e) {} })()`;

/** Replace window.print (page and every frame made from now on) by a counter; the returned function puts it back. */
async function stubPrints(page: Page): Promise<() => Promise<void>> {
  const h = (f: Frame) => { f.evaluate(STUB_PRINT).catch(() => undefined); };
  page.on('frameattached', h);
  page.on('framenavigated', h);
  for (const f of page.frames()) h(f);
  await page.evaluate(STUB_PRINT);
  return async () => {
    page.off('frameattached', h);
    page.off('framenavigated', h);
    await page.evaluate(UNSTUB_PRINT).catch(() => undefined);
  };
}
const prints = (app: App) => app.page.evaluate(() => (window as unknown as { __mbPrints?: number }).__mbPrints || 0);
const printWindow = (app: App) => app.page.locator(`${M} select#format`).isVisible().catch(() => false);

/** New bill for `party` (made on the first call), QA_Item_Exempt 100.00, F10 + Mode Of Payment SAVE; waits for the save
 *  and then up to 10 s for a print. Returns the Bill No. and what came: the Print window and/or a direct print. */
async function saveBill(app: App, party: string, create: boolean): Promise<{ no: string; window: boolean; printed: number }> {
  await os.newSaleBill(app);
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await os.itemLine(app, 100);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await app.page.evaluate(() => { (window as unknown as { __mbPrints?: number }).__mbPrints = 0; });
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 6 && !/Saved Successfully/.test(await toasts()); i++) {
    const t = (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join(' ');
    if (/Mode Of Payment/i.test(t)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (credit)' });
    else await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  expect(await toasts(), 'the bill is saved').toMatch(/Sale Bill Saved Successfully/);
  let window = false;
  let printed = 0;
  for (let i = 0; i < 20 && !window && !printed; i++) {
    await app.sleep(0.5);
    window = await printWindow(app);
    printed = await prints(app);
  }
  await app.sleep(2);                                   // let a late one show as well
  window = window || await printWindow(app);
  printed = await prints(app);
  await app.note(`After the save: Print window ${window ? 'shown' : 'not shown'}, direct print calls ${printed}`);
  return { no, window, printed };
}

test('Bill Direct print After Save = Yes skips the print window after saving',
  { tag: ['@TC_CSAL_150', '@p3', '@sales', '@print'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_150', createsData: true });
  const party = os.freshName('QA_Party_150');
  const bills: string[] = [];
  let unstub: () => Promise<void> = async () => undefined;

  try {
    await test.step("1. Open Settings (gear icon) > Control Room > Configure, search the setting by name 'Bill Direct print After Save', set Yes and save", async () => {
      await app.useCompany(os.COMPANY);
      unstub = await stubPrints(app.page);                            // the page and print frames made later
      await app.setSetting(`${SETTING} = Yes`);
    });

    let yes = { no: '', window: false, printed: 0 };
    await test.step('2. Open Sale > Bill > + (Create), add an item, press F10', async () => {
      yes = await saveBill(app, party, true);
      bills.push(yes.no);
    });

    await test.step('3. Note what opens after the save; cancel the browser print dialog', async () => {
      await app.screenshot('TC_CSAL_150_yes');
      expect(yes.printed, 'Yes: right after saving the browser print dialog opens directly').toBeGreaterThan(0);
      expect(yes.window, 'Yes: without the Print / Share window').toBe(false);
      await os.home(app);
    });

    await test.step('4. Set the setting back to No and save', async () => {
      await app.setSetting(`${SETTING} = No`);
    });

    await test.step('5. Create another sale bill and press F10', async () => {
      const no = await saveBill(app, party, false);
      bills.push(no.no);
      await app.screenshot('TC_CSAL_150_no');
      expect(no.window, 'No: the Print window opens after saving').toBe(true);
      await os.home(app);
    });
  } finally {
    await unstub();                                   // window.print back, also after a failure
  }

  await test.step('Clean-up: delete the two test bills', async () => {
    for (const b of bills) {
      const said = await os.deleteBill(app, b);
      expect(said, `bill ${b} is deleted`).not.toMatch(/Can't Delete/i);
    }
    await os.home(app);
  });
});
