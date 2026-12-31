// TC_MCAU_046: Opening stock of a serial item asks for serials and rejects a serial already in stock   (P1)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml + backend/config/case_details.json (the sheet steps below, word
// for word). Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 545 (Priyanka Dixit:
// "Working fine").
// Code: batchitem.component.ts saveBatchData :669-701 - F10 Save of an item's opening serials calls
// CheckDplicateParaMultiSerialNumberItemwise (reads dbo.Itemparameteropeningstock, per item) and refuses a serial that is
// already in stock with the alert 'Duplicate Serial' (also when the same serial is twice in the grid); nothing is saved.
// Test data the script makes itself, only when absent and kept for the next run: serial item QA_Samsung_A15_046 (for
// 'Samsung A15 8/128') in the existing Serial No. Wise group 'Mobile Setup' (created only when missing), Numbering Manual
// when the form asks, and its opening serial IMEI-OPEN-001 (the sheet's serial; the check is per item).
// Opening serial screen as verified live 19-Nov-2026 (sales/TC_MCAU_047): Master > Opening Balance > Stock -> Main Store ->
// item -> 'Generate Auto Item Serial Numbers': Item Qty #qty, Starting Serial No. #startAutoNo, #save; serial column
// paramPredefineConfig1; the 'F10 Save' button. The serial goes in through #startAutoNo (one row of Qty 1).
// Settings: Parameters wise Inventory = Yes is only read.
// Destructive: creates one item with one opening serial (kept as test data), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; 30-Dec-2026 (tracker agent F5) Groups drop-down picker, the duplicate check
// read after F10 (code), fixed test data. Live status: artifacts/tracker_2026-12-30/STATUS_F5.md.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as f5 from '../../lib/trackerF5Steps';

const GROUP = 'Mobile Setup';
const ITEM = 'QA_Samsung_A15_046';
const SN = 'IMEI-OPEN-001';
const OPEN_ROW = (sn: string) => `xpath=//div[@role="row"][.//div[@col-id="paramPredefineConfig1" and normalize-space()="${sn}"]]`;
const F10_SAVE = 'xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")] >> visible=true';

/** Master > Opening Balance > Stock -> Main Store -> ITEM (Enter): its opening serial screen. */
async function openingSerials(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: 'Main Store' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.fill('input[placeholder="Search here.."] >> visible=true', ITEM, { optional: true, note: `Search ${ITEM}` });
  await app.waitText(ITEM);
  await app.click(`xpath=//*[normalize-space(text())="${ITEM}"]`, { note: `Select item ${ITEM}` });
  await app.press('Enter');
  await app.waitText('Generate Auto Item Serial Numbers', { note: 'the serial window opens' });
  await app.sleep(1.5);
}

/** Qty 1 from serial `sn` (#qty, #startAutoNo, #save). Returns what the app said. */
async function addSerial(app: App, sn: string): Promise<string> {
  const mark = await f5.toastMark(app);
  await app.fill('#qty', '1', { insideModal: true, note: 'Item Qty 1' });
  await app.fill('#startAutoNo', sn, { insideModal: true, note: `Item Serial Number ${sn}` });
  await app.click('#save', { insideModal: true, note: 'Save in the window (adds the row)' });
  await app.sleep(2.5);
  const out = await f5.saidSince(app, mark);
  await app.note(`after the window's Save: ${out || '(nothing)'}`);
  return out;
}

/** F10 Save of the opening serials. Returns what the app said. */
async function saveOpening(app: App): Promise<string> {
  const mark = await f5.toastMark(app);
  await app.click(F10_SAVE, { note: 'F10 Save the opening stock' });
  await f5.until(app, async () => /\S/.test(await f5.toastsSince(app, mark)), 6000);
  await app.sleep(1.5);
  const out = await f5.saidSince(app, mark);
  await app.note(`after F10 Save: ${out || '(nothing)'}`);
  return out;
}

const timesListed = async (app: App, sn: string) => (app.failed ? -1 : app.page.locator(OPEN_ROW(sn)).count());

/** Leave the opening serial screen without saving. */
async function leaveOpening(app: App): Promise<void> {
  await app.click('#btnOk', { optional: true, insideModal: true, note: 'OK on a message (when shown)' });
  await os.home(app);
}

test('Opening stock of a serial item asks for serials and rejects a serial already in stock → serial item with opening IMEI-OPEN-001 → Opening Balance > Stock → item, Qty 1 → IMEI-OPEN-001 again → Save → "Duplicate Serial", only one IMEI-OPEN-001',
  { tag: ['@TC_MCAU_046', '@p1', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_046', createsData: true });
  let said = '';
  try {
    await test.step(`Preconditions: serial item 'Samsung A15 8/128' (here ${ITEM}) in '${GROUP}', Numbering Manual; its opening stock already holds ${SN}`, async () => {
      await app.useCompany('QA Mobile Trade');
      await app.assertSetting('Parameters wise Inventory = Yes');
      await f5.multiGroupList(app);
      if (!(await f5.groupListed(app, GROUP))) await f5.ensureSerialGroup(app, GROUP, ['IMEI Number', 'Model Name']);
      await f5.ensureGroupItem(app, ITEM, GROUP);
      await openingSerials(app);
      const n = await timesListed(app, SN);
      await app.note(`TEST DATA: ${SN} in the opening of ${ITEM}: ${n} row(s)`);
      if (n === 0) {
        await addSerial(app, SN);
        const out = await saveOpening(app);
        if (!app.failed) expect(out, `test data: the opening serial ${SN} is saved`).not.toMatch(/Duplicate Serial|error/i);
        await openingSerials(app);
        if (!app.failed) expect(await timesListed(app, SN), `test data: ${SN} is in the opening stock`).toBe(1);
      }
      await leaveOpening(app);
    });

    await test.step('1. Open Master > Opening Balance > Stock', async () => {
      await os.home(app);
      await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
      await app.sleep(2);
    });

    await test.step(`2. Select item 'Samsung A15 8/128' (here ${ITEM}) and add Qty 1`, async () => {
      await openingSerials(app);
      if (!app.failed) expect(await timesListed(app, SN), `${SN} is already in the opening stock (once)`).toBe(1);
    });

    await test.step(`3-4. When the serial window opens, type '${SN}' in Item Serial Number; fill IMEI Number, Model Name and rates; press Enter`, async () => {
      said = await addSerial(app, SN);
      await app.note(`rows with ${SN} in the grid now: ${await timesListed(app, SN)}`);
      await app.screenshot('TC_MCAU_046_duplicate_row');
    });

    await test.step('5. Click Save in the window and try to Save the opening stock (F10)', async () => {
      if (!/Duplicate Serial/i.test(said)) said += ` | F10: ${await saveOpening(app)}`;
      await app.screenshot('TC_MCAU_046_duplicate');
      await app.note(`the app said: ${said}`);
      if (!app.failed) expect(said, "the duplicate serial is refused: alert 'Duplicate Serial'").toMatch(/Duplicate Serial/i);
      await leaveOpening(app);
      await openingSerials(app);
      if (!app.failed) expect(await timesListed(app, SN), `opening stock still has only one '${SN}'`).toBe(1);
      await leaveOpening(app);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveOpening(app);
    });
  }
});
