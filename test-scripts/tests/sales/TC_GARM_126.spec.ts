// TC_GARM_126: Barcode Required = Master wise in a garment company - scanning the item barcode ignores variants   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used a fixed barcode for M1.
// Test data: QA_Shirt's master barcode M1 is READ from the Item List's 'Barcode' column (lib/barcodeSteps.itemListValue,
// TODO live: the column was never read on screen). QUESTION: when QA_Shirt has no master barcode the precondition check
// fails - Item Master > Barcode was never recorded, so the script cannot add one.
// Settings: Control Room 'Barcode Required' = Master wise for the case; the sheet's last step sets it back to
// 'Parameter wise' (and the fixture puts back the original value in any case).
// Scan as in the passing sales/TC_GARM_086 (Barcode cell -> #txt-tmp_barcode-0 -> Enter).
// QUESTION: the sheet's expected is a record ('either the variant window opens, or save is refused for the line with no
// variant'): the spec asserts that one of the two happens.
// Not destructive: nothing is saved (Esc + Yes); the setting is restored.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';
import * as bs from '../../lib/barcodeSteps';

const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';

async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
}

test('Barcode Required = Master wise in a garment company → QA Garment → Control Room Barcode Required = Master wise → new Sale Bill (Cash Account) → scan QA_Shirt master barcode M1 → QA_Shirt loads → a variant must still be chosen (variant window, or save refused) → Esc, nothing saved → Barcode Required back to Parameter wise',
  { tag: ['@TC_GARM_126', '@p2', '@sales', '@garment', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_126', createsData: false });
  let m1 = '';
  let since = 0;
  let variantWindow = false;

  await app.useCompany(CO);
  m1 = (await bs.itemListValue(app, SHIRT, 'Barcode')).trim();
  if (!app.failed) expect(m1, `precondition: ${SHIRT} has a master barcode M1 (Item List 'Barcode')`).not.toBe('');

  try {
    await test.step("1. Click the gear icon (Control Room) > Configure, type 'Barcode Required' in the Search box; set it to 'Master wise'; Save and answer Yes to the confirmation pop-ups", async () => {
      await app.setSetting('Barcode Required = Master wise');
    });

    await test.step('2. Press Alt+N (or Sale > Bill) for a new sale bill; click the bill Date and press Enter (Cash Account fills in)', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill, Alt+N' });
      await app.waitText('Invoice Value');
      await app.sleep(3);
      await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date' });
      await app.press('Enter');
      await app.sleep(2);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Cash Account: close the party list when it opened' });
    });

    await test.step('3. Click the first Barcode cell of the item grid; type M1 and press Enter', async () => {
      since = await bs.mark(app);
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
      await app.fill('#txt-tmp_barcode-0', m1, { note: `Master barcode M1 = ${m1}` });
      await app.press('Enter');
      await app.sleep(3);
    });

    await test.step('4. Look at row 1 and whether a variant window opens', async () => {
      await app.screenshot('TC_GARM_126_scan');
      if (app.failed) return;
      const win = await windows(app);
      variantWindow = /Show All Parameter|Selected Product/i.test(win);
      const item = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]').innerText().catch(() => '')).trim();
      await app.note(`After M1: row 1 item "${item}", windows: ${win.slice(0, 300) || '(none)'}; app said: ${await bs.said(app, since)}`);
      expect(item === SHIRT || (variantWindow && win.includes(SHIRT)), 'QA_Shirt loads from M1 (master barcode found)').toBe(true);
    });

    await test.step('5. If no variant was chosen, press F10/End to try saving', async () => {
      if (app.failed || variantWindow) return;
      const before = await bs.mark(app);
      await app.press('F10', { note: 'F10: try to save a line with no variant' });
      await app.sleep(3);
      const said = await bs.said(app, before);
      await app.note(`F10 with no variant: ${said || '(nothing shown)'}`);
      await app.screenshot('TC_GARM_126_save_try');
      expect(said, 'A variant must still be chosen: save is refused for the line with no variant').not.toMatch(/Saved Successfully/i);
      expect(said.trim(), 'the refusal says why').not.toBe('');
    });

    await test.step('6. Press Esc and answer Yes to close the bill without saving', async () => {
      await id.leaveSaleBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step("7. Click the gear icon (Control Room) > Configure, type 'Barcode Required' in the Search box; set it back to 'Parameter wise'; Save, Yes", async () => {
        await id.leaveSaleBill(app);
        await app.setSetting('Barcode Required = Parameter wise');
        await os.home(app);
      });
    });
  }
});
