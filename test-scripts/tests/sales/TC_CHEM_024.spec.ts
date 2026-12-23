// TC_CHEM_024: Sale return and Brk/Exp receive accept an expired batch without the expiry block   (P1)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Screens from live-verified siblings in QA Pharma Distribution:
// TC_CHEM_021 / TC_CHEM_022 (20-Nov-2026): Alt+N, Enter on Date -> 'Select Party'; bill Settings (#aControlRoomSetting) >
// Advance Setting > 'Expiry & MFG4' > Configure with #nearExpiredItemsonBilling and
// #allowRateZERORateorBanIndicateforExpiredItems, btn-Save; typing QA_BATCH_ITEM in the Product cell, batch window
// 'Closing Qty.', typing the batch name selects its row, Enter takes it, line batch cell col-id batchLinkID, the expiry
// block text '<batch> Expired!' / 'Batch Expired'. Sale > Return list / delete: lib/outstandingSteps.
// Test data: the sheet's QA data - QA_Party_Debtor and QA_BATCH_ITEM batch QA_B_EXP (exp 10-2026, expired). An expired
// batch cannot be made by the script (live 15-Dec-2026, lib/testData: a purchase does not take a past expiry), so the
// QA company's QA_B_EXP is used; the returns are manual returns (no earlier sale needed).
// Settings: the two Expiry & MFG4 values are set to Ban for the test and put back to what they were in a finally.
// Destructive: saves one sale return (deleted at the end) and one Brk/Exp Receive (kept) for QA_B_EXP qty 1.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Pharma Distribution';
const PARTY = 'QA_Party_Debtor';
const ITEM = 'QA_BATCH_ITEM';
const BATCH = 'QA_B_EXP';
const M = 'ngb-modal-window';
const NEAR = '#nearExpiredItemsonBilling';
const EXPIRED = '#allowRateZERORateorBanIndicateforExpiredItems';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');

/** Open a sale bill (to reach the bill Settings), set the Expiry & MFG4 selects; returns their values before. */
async function expirySettings(app: App, want: Record<string, string>): Promise<Record<string, string>> {
  await os.home(app);
  await app.press('Alt+N', { note: 'Sale Bill (for its Settings)' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.press('Enter', { note: 'Date -> party list' });
  await app.waitText('Select Party');
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('#aControlRoomSetting', { note: 'Bill Settings (gear icon)' });
  await app.sleep(3);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: 'Advance Setting tab' });
  await app.sleep(2);
  await app.click("xpath=//*[normalize-space()='Expiry & MFG4']/ancestor::*[.//button[normalize-space()='Configure']][1]//button[normalize-space()='Configure']", { note: 'Expiry & MFG4: Configure' });
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
  const before: Record<string, string> = {};
  for (const [sel, v] of Object.entries(want)) {
    before[sel] = await app.page.locator(`${sel} >> visible=true`).first().evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text?.trim() || '').catch(() => '');
    await app.select(sel, v, { note: `${sel} = ${v}` });
    await app.assertValue(`${sel} >> visible=true`, v);
  }
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Save the Expiry & MFG4 settings' });
  await app.sleep(2);
  await app.press('Escape', { optional: true, note: 'Close the settings panel' });
  await app.sleep(1);
  await os.home(app);
  await app.note(`Expiry & MFG4 before: ${JSON.stringify(before)}`);
  return before;
}

/** Steps 2-5 on the open document: QA_BATCH_ITEM, batch QA_B_EXP, Qty 1, F10. Returns what the app said. */
async function expiredLine(app: App): Promise<{ blocked: boolean; onLine: boolean; saved: string }> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  for (const ch of ITEM) await app.press(ch, { note: `Type ${ITEM}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true, note: `Pick ${ITEM}` });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  for (const ch of BATCH) await app.press(ch, { note: `Type ${BATCH}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="${BATCH}"]]`, { note: `${BATCH} (10-2026) is the highlighted batch` });
  const toasts = os.watchToasts(app);
  await app.press('Enter', { note: `Select ${BATCH}` });
  await app.sleep(2.5);
  const said = (await toasts()) + ' ' + (await modalsText(app));
  const blocked = /Expired!|Batch Expired/i.test(said);
  const onLine = (await app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${BATCH}")])[1]`).count()) > 0;
  if (blocked || !onLine) return { blocked, onLine, saved: '' };
  const q = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
  await app.press('Control+a', { target: q });
  await app.fill(q, '1', { note: 'Qty 1' });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  const saveToasts = os.watchToasts(app);
  for (let i = 0; i < 8 && !/Saved Successfully|successfully/i.test(await saveToasts()); i++) {
    const t = await modalsText(app);
    if (/Allow Without Bill No/i.test(t)) await app.click('#btnYes', { insideModal: true, note: 'Allow Without Bill No.? Yes' });
    else if (/Mode Of Payment/i.test(t)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    else await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  return { blocked, onLine, saved: await saveToasts() };
}

test('Sale return and Brk/Exp receive accept an expired batch without the expiry block',
  { tag: ['@TC_CHEM_024', '@p1', '@sales', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_024', createsData: true });
  let before: Record<string, string> = {};
  let cn = '';

  await app.useCompany(COMPANY);
  try {
    await test.step('Precondition: Expiry & MFG settings: Near By On Sale & Purchase Bill Setting = Ban; expired items = Ban; BRK/EXP Receive = Yes', async () => {
      before = await expirySettings(app, { [NEAR]: 'Ban', [EXPIRED]: 'Ban' });
      await app.setSetting('BRK/EXP Receive = Yes');
    });

    await test.step('1. Open Sale > Return > Create; Enter on Date; pick party QA_Party_Debtor', async () => {
      await os.home(app);
      await app.openScreen('sale_return', { note: 'Sale > Return > +' });
      await app.waitText('Party Name');
      await app.sleep(3);
      await app.press('Enter', { optional: true, unlessText: 'Select Party', note: 'Date -> party list' });
      await app.waitText('Select Party');
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true });
      await app.press('Enter');
      await app.sleep(3);
      await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, optional: true, note: 'Close Returns of Bills (manual return)' });
      await app.sleep(2);
      cn = await app.readValue('[formcontrolname="entryNo"]', 'crNo', { note: 'Cr. Note No.' });
    });

    await test.step('2-5. In Product type QA_BATCH_ITEM and pick it; in the batch window select QA_B_EXP (10-2026) and press Enter; Qty: 1; press Enter; press F10 (Save) and close the print window', async () => {
      const r = await expiredLine(app);
      await app.screenshot('TC_CHEM_024_return');
      expect(r.blocked, "Sale Return: no 'QA_B_EXP Expired!' / 'Batch Expired' block").toBe(false);
      expect(r.onLine, 'Sale Return: QA_B_EXP is put on the line').toBe(true);
      expect(r.saved, 'Sale Return: the entry saves').toMatch(/Sale Return Credit Note Saved Successfully/i);
      await os.home(app);
    });

    await test.step('6. Open Sale > Brk/Exp Receive (+); Enter on Date; pick QA_Party_Debtor; Bill details: Returns of Bills = Manual > OK', async () => {
      await os.home(app);
      await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: Sale' });
      await app.sleep(2);
      await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]/following-sibling::a[contains(@class,"addLInks")]', { note: 'Sale > Brk/Exp Receive (+)' });
      await app.waitText('Party Name');
      await app.sleep(3);
      await app.press('Enter', { optional: true, unlessText: 'Select Party', note: 'Date -> party list' });
      await app.waitText('Select Party');
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true });
      await app.press('Enter');
      await app.sleep(3);
      await app.select('xpath=(//ngb-modal-window)[last()]//select[.//option[normalize-space()="Manual"]]', 'Manual', { insideModal: true, optional: true, note: 'Returns of Bills = Manual' });
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]', { insideModal: true, optional: true, note: 'OK' });
      await app.sleep(2);
    });

    await test.step('7. Repeat steps 2-5', async () => {
      const r = await expiredLine(app);
      await app.screenshot('TC_CHEM_024_brkexp');
      expect(r.blocked, "Brk/Exp Receive: no 'QA_B_EXP Expired!' / 'Batch Expired' block").toBe(false);
      expect(r.onLine, 'Brk/Exp Receive: QA_B_EXP is put on the line').toBe(true);
      expect(r.saved, 'Brk/Exp Receive: the entry saves').toMatch(/Saved Successfully|successfully/i);
      await os.home(app);
    });
  } finally {
    if (Object.keys(before).length) {
      const back: Record<string, string> = {};
      for (const [k, v] of Object.entries(before)) if (v) back[k] = v;
      if (Object.keys(back).length) await expirySettings(app, back).catch(() => undefined);
    }
  }

  await test.step('Clean-up: delete the test sale return', async () => {
    if (cn) {
      const said = await os.deleteReturn(app, cn);
      expect(said, 'the test return is deleted').not.toMatch(/Can't Delete/i);
    }
    await os.home(app);
  });
});
