// TC_GARM_010: Purchase Rate Display on Parameter Window in Sale = No hides P.Rate in the sale variant window   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (live 14-Dec-2026): Settings gear > Control Room Configure > Search; Esc > 'Save Changes ?' > Save >
// 'Changes in control room setting, page need to refresh.' > OK (crUi.escSave); row select#ddl4606 (control_room.json;
// QA Garment baseline No). Sale flow in QA Garment from sales/TC_GARM_054 / 055 / 058 (passed live 19/20-Nov-2026):
// Sale Bill screen, Barcode cell tmp_barcode, Enter > 'Select Item' #searchItems > QA_Shirt > Enter > variant list
// ('Show All Parameter') > Black row > Enter = the qty (variant) window, columns as ag-grid header cells.
// Data: QA_Shirt with purchased variants is the QA Garment seed item (backend/config/qa_data.json, kept topped up by
// backend/framework/test_data.py); no library step can make a parameter item with variants, so the test fails if missing.
// Party: QA Garment's bill opens on Cash Account (Ask Party in Retail Billing = Don't Ask in its setup, TC_GARM_054), so
// the sheet's 'select party QA_Party_Debtor' is not needed for the variant window; nothing is saved.
// QUESTION: the variant's purchase rate is not recorded in the QA data, so with Yes the test asserts the P.Rate column
// is shown and its Black/S cell holds a rate above 0, not an exact value.
// Settings: the baseline (No) is registered first; the change to Yes is told to the App, the teardown and the clean-up
// block put No back. Destructive: changes one setting (put back); no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Garment';
const CSS = 'select#ddl4606';
const LABEL = 'Purchase Rate Display on Parameter Window in Sale';
const QTY_WIN = '(//ngb-modal-window)[1]';
const HEADER = (t: string) => `xpath=${QTY_WIN}//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="${t}"]`;

/** Steps 2-7: Control Room > search > set the value > Esc > Save > refresh alert > Ok. */
async function setOnScreen(app: App, value: 'Yes' | 'No'): Promise<void> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Purchase Rate Display on Parameter Window');
  await app.assertVisible(CSS, { note: `the row '${LABEL}'` });
  if ((await crUi.shown(app.page, CSS)) !== value) {
    await crUi.setAndSave(app, CSS, LABEL, value, `TC_GARM_010_saved_${value}`);
  } else {
    await app.note(`${LABEL} is already ${value}`);
    await app.press('Escape');
    await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true });
    await app.sleep(2);
  }
  await os.home(app);
}

/** Steps 8-11: new sale bill, Enter on the empty Barcode cell, QA_Shirt, Black/S: the qty (variant) window. */
async function openVariantWindow(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: "Sale > Bill > '+' (new bill)" });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'the Barcode cell' });
  await app.press('Enter', { note: "Enter on the empty Barcode cell: 'Select Item' opens" });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true, note: 'Search QA_Shirt' });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]', { note: 'QA_Shirt found' });
  await app.press('Enter', { note: 'Enter on QA_Shirt: the variant list opens' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]][.//div[@col-id="paramPredefineConfigLinkid3text" and normalize-space()="S"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Pick Black/S' });
  await app.press('Enter', { note: 'Enter: the qty (variant) window' });
  await app.sleep(2);
  await app.assertVisible(HEADER('Qty'), { note: 'the qty window is open (column Qty)' });
}

test('Purchase Rate Display on Parameter Window in Sale = No hides P.Rate in the sale variant window',
  { tag: ['@TC_GARM_010', '@p2', '@company', '@settings', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_010', createsData: true });
  const page = app.page;

  try {
    await test.step("1. Log in and open the company named in 'Before you start'", async () => {
      await app.useCompany(CO);
      await app.ensureSetting(`${LABEL} = No`);   // backup: the baseline value is registered for the put-back
    });

    await test.step("2-7. Settings (gear) > 'Control Room' Configure; search 'Purchase Rate Display on Parameter Window in Sale' and set it to No; Esc > 'Save Changes' > Save > refresh alert > Ok", async () => {
      await setOnScreen(app, 'No');
      await app.assertSetting(`${LABEL} = No`);
    });

    await test.step("8-11. Open Sale > Bill and click '+'; select the party; Enter on the empty Barcode cell; search QA_Shirt; pick Black/S and press Enter; look at the columns of the qty (variant) window", async () => {
      await openVariantWindow(app);
      await app.screenshot('TC_GARM_010_no');
      await app.assertNotVisible(HEADER('P.Rate'), { note: 'Setting No: the variant window has no P.Rate column' });
    });

    await test.step('12. Esc and close the bill without saving', async () => {
      await os.home(app);
    });

    await test.step('13. Set the setting to Yes, save, and repeat the sale bill steps', async () => {
      await setOnScreen(app, 'Yes');
      await app.assertSetting(`${LABEL} = Yes`);
      await openVariantWindow(app);
      await app.screenshot('TC_GARM_010_yes');
      await app.assertVisible(HEADER('P.Rate'), { note: 'Setting Yes: a P.Rate column is shown' });
      // ag-grid: the header cell and the row cells of one column share its col-id
      const colId = (await page.locator(HEADER('P.Rate')).first().getAttribute('col-id')) || '';
      expect(colId, 'the P.Rate column has a column id').not.toBe('');
      const cell = page.locator(`xpath=${QTY_WIN}//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@role="gridcell"][@col-id="${colId}"]`).first();
      const txt = ((await cell.innerText().catch(() => '')) || '').trim();
      await app.note(`P.Rate of Black/S: ${txt}`);
      // QUESTION: exact purchase rate of the variant not recorded (see the header)
      expect(os.num(txt), "the P.Rate column shows the variant's purchase rate (above 0)").toBeGreaterThan(0);
      await os.home(app);   // Esc, close the bill without saving
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('14. Restore the Control Room backup', async () => {
        await os.home(app);
        await app.setSetting(`${LABEL} = No`);
        await app.assertSetting(`${LABEL} = No`);
        await os.home(app);
      });
    });
  }
});
