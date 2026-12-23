// TC_CHEM_029: MFG Date field appears in the purchase batch window only when MFG Date Required = Yes   (P2; setting 165)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Pharma Distribution (sheet). 'Expiry Date Required?' must be Yes (precondition; KB: the Mfg. Date shows only
// when isMfgDateRequired == T and isExpiaryDate == T) and 'MFG Date required' is set Yes, then No. Both are bill settings
// (Sale bill gear > Advance Setting > 'Expiry & MFG' > Configure): the spec reads them first and puts them back in a
// finally block, because the fixture puts back only Control Room rows.
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_029_<time>), fresh Party Bill Nos. (QA-PB-<time>) and
// NEW batch names; nothing is saved. The sale bill that carries the settings gear uses the QA customer QA_Party_Debtor.
// Selectors: gear #aControlRoomSetting, last tab, 'Expiry & MFG' Configure, #isExpiaryDate, #btn-Save from
// sales/TC_CHEM_017 (passed 20-Nov); purchase batch flow from purchase/TC_CHEM_145 (live 11-Dec). TODO live: the 'MFG Date
// required' box of the Expiry & MFG window and where the Mfg. Date shows (grid column next to Exp. Date, or the Batch
// Details window): both places are looked at.
// Destructive: no purchase is saved; the two bill settings are put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const CUSTOMER = 'QA_Party_Debtor';
const MFG_BOX = 'xpath=(//ngb-modal-window//*[contains(translate(normalize-space(text()),"mfg","MFG"),"MFG")][contains(translate(normalize-space(text()),"REQUIRED","required"),"required")]/following::select[1])[1]';

/** Alt+N new Sale Bill, Enter on Date, QA_Party_Debtor in 'Select Party' (sales/TC_CHEM_017). */
async function newSaleBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+N', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter', { note: 'Date -> party list' });
  await app.waitText('Select Party');
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${CUSTOMER}"]`, { insideModal: true, note: `Party ${CUSTOMER}` });
  await app.press('Enter');
  await app.sleep(3);
}

/** On an open sale bill: gear > Advance Setting > Expiry & MFG > Configure; Expiry Date Required? = Yes, MFG Date required =
 *  `mfg`; saved; the bill is left. Returns the two values it had. */
async function setMfg(app: App, mfg: string, expiry = 'Yes'): Promise<{ mfg: string; expiry: string }> {
  await app.click('#aControlRoomSetting', { note: 'Bill Settings gear icon' });
  await app.sleep(2.5);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: "'Advance Setting' tab" });
  await app.sleep(2);
  await app.click('xpath=//*[starts-with(normalize-space(),"Expiry & MFG")]/ancestor::*[.//button[normalize-space()="Configure"]][1]//button[normalize-space()="Configure"]', { note: "Configure on the 'Expiry & MFG' card" });
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
  const text = (sel: string) => app.page.locator(sel).first().evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text?.trim() ?? '').catch(() => '');
  const was = { mfg: await text(MFG_BOX), expiry: await text('#isExpiaryDate >> visible=true') };
  await app.note(`Expiry & MFG before: Expiry Date Required? '${was.expiry}', MFG Date required '${was.mfg}'`);
  await app.select('#isExpiaryDate', expiry, { note: `Expiry Date Required? = ${expiry}` });
  await app.select(MFG_BOX, mfg, { insideModal: true, note: `MFG Date required = ${mfg}` });
  await app.assertValue(MFG_BOX, mfg);
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Save' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, note: 'Close the settings panel' });
  await app.sleep(2);
  await pur.leaveBill(app);
  return was;
}

/** Is a Mfg. Date field / column on screen (outside the settings window)? */
const mfgShown = (app: App) => app.page.evaluate(() => [...document.querySelectorAll('label, span, div, th, input')]
  .filter((e) => (e as HTMLElement).getClientRects().length && !(e as HTMLElement).closest('[class*="setting"]'))
  .some((e) => /^m(f|an)g\.?\s*(date|dt)\b/i.test(((e as HTMLElement).innerText || (e as HTMLInputElement).placeholder || e.getAttribute('formcontrolname') || e.id || '').trim()))).catch(() => false);

/** Steps 5-8: Purchase > Bill > Create, supplier, Party Bill No., QA_BATCH_ITEM, new batch: is a Mfg. Date field next to Expiry? */
async function batchWindowHasMfg(app: App, supplier: string, shot: string): Promise<boolean> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, os.freshName('QA-PB').replace('_', '-'));
  await pur.pickItem(app, ITEM);
  await pur.newBatch(app, os.freshName('M029').replace('_', ''));
  await pur.expiry(app, '1228', 'Enter');
  let seen = await mfgShown(app);
  if (!seen) {
    // the Batch Details window (Purchase Details: ... Mfg Date, Exp Date) after Qty / Rate
    await pur.cell(app, 'quantity', 1);
    await pur.cell(app, 'free', 0);
    await pur.cell(app, 'salePurchaseRate', 70);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
    await app.waitText('Batch Details', { note: 'Batch Details window' });
    seen = await mfgShown(app);
  }
  await app.screenshot(shot);
  await app.note(`Mfg. Date field shown: ${seen}`);
  return seen;
}

test('MFG Date field appears in the purchase batch window only when MFG Date Required = Yes',
  { tag: ['@TC_CHEM_029', '@p2', '@purchase', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_029', createsData: false });
  const supplier = os.freshName('QA_Supp_CHEM_029');
  let before: { mfg: string; expiry: string } | null = null;

  try {
    await app.useCompany('QA Pharma Distribution');
    await td.ensureItem(app, ITEM);

    await test.step("1. Press Alt+N (new Sale Bill); press Enter on Date and pick party QA_Party_Debtor in 'Select Party'", async () => {
      await newSaleBill(app);
    });

    await test.step("2-4. Click the Bill Settings gear icon on the bill (top right); open the 'Advance Setting' tab and click Configure on the 'Expiry & MFG' card; set MFG Date required = Yes; save; leave the bill", async () => {
      before = await setMfg(app, 'Yes');
    });

    await test.step('5-8. Open Purchase > Bill > Create; enter Entry Date; pick supplier QA_Supplier; type Party Bill No. QA-PB-<date>; in Product type QA_BATCH_ITEM and pick it; the batch window opens; look at the fields of the batch window next to Expiry', async () => {
      expect(await batchWindowHasMfg(app, supplier, 'TC_CHEM_029_yes'), "Yes: a 'Mfg. Date' field is shown next to Expiry").toBe(true);
    });

    await test.step('9. Press Esc and leave without saving', async () => {
      await pur.leaveBill(app);
    });

    await test.step('10. Set MFG Date required = No and repeat steps 5-8', async () => {
      await newSaleBill(app);
      await setMfg(app, 'No');
      expect(await batchWindowHasMfg(app, supplier, 'TC_CHEM_029_no'), 'No: no Mfg. Date field').toBe(false);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      const was = before as { mfg: string; expiry: string } | null;
      if (was && was.mfg && was.expiry) {
        // both bill settings go back to the values they had before the test
        await newSaleBill(app);
        await setMfg(app, was.mfg, was.expiry);
      }
      await os.home(app);
    });
  }
});
