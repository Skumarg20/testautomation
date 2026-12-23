// TC_CHEM_167: Update batch details (MRP / expiry) from the batch list is reflected in the next sale   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself, in each company: QA_BATCH_ITEM (lib/testData.ensureBatchItem, created when missing)
//   and a NEW batch QAB167<ddHHmmss> (the sheet's QA_B_A, unique per run) bought with one purchase of 5 at 50, expiry
//   06/2027 (lib/testData.buyBatch; QA_SUPPLIER created when missing). Its MRP at purchase is whatever the purchase gave
//   it (the sheet's 100 is only the 'before' value); the edit sets MRP 105, expiry 09/2027, which the sale must show.
// Companies: QA Chemist (type 5), then QA Pharma Distribution (type 13) - the sheet's 'repeat in QA Pharma Distribution'.
// Screens: Item List (Alt+I) -> the item -> F4 -> 'Batch List' -> 'Select Batch' (col-id batchName) as sales/TC_SALE_082 /
//   reports/TC_CHEM_187. TODO live: editing a batch there was never recorded: F3 on the batch row is taken as 'modify'
//   (ProcessInBatchComponent has an f3button input; the API is StockOpeningBalance/updateBatchDetails), the window as
//   'Batch Details' with #txtmrp (as the purchase batch window) and an expiry box whose id contains 'xp'; Save = its Save /
//   F10. The sale row's MRP / expiry are read by the grid header text (M.R.P / Exp).
// Destructive: a purchase bill and a batch stay in each QA company (the batch's MRP / expiry are changed); the sale bill
//   is NOT saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as bc from '../../lib/barcodeSteps';
import { buyBatch, ensureBatchItem } from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const COMPANIES = ['QA Chemist', 'QA Pharma Distribution'];
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName"][normalize-space()="${b}"]]`;
const pick = (r: osr.GridRow | undefined, re: RegExp): string => (r ? (Object.entries(r).find(([k]) => re.test(k.trim())) ?? ['', ''])[1] : '');

/** Steps 1-2: Item List, QA_BATCH_ITEM, F4 -> 'Batch List' -> 'Select Batch'. */
async function batchList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.fill('input#searchItems', ITEM);
  await app.sleep(3);
  await app.click(`xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="${ITEM}"]]//div[@col-id="Product"]`, { note: ITEM });
  await app.sleep(1);
  await app.press('F4', { note: 'F4' });
  await app.waitText('Batch List');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Batch List"]', { insideModal: true, note: 'Batch List' });
  await app.waitText('Select Batch');
  await app.sleep(3);
}

/** Step 3: edit batch `b` - MRP `mrp`, expiry `mmyyyy` - and save. Returns what the app said. */
async function editBatch(app: App, b: string, mrp: number, mmyyyy: string): Promise<string> {
  await app.click(`xpath=(${batchRow(b)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${b}` });
  await app.press('F3', { note: 'F3: modify the batch' });
  await app.sleep(2);
  await app.assertVisible('#txtmrp', { note: 'the batch details window (MRP box) is open' });
  await app.press('Control+a', { target: '#txtmrp' });
  await app.fill('#txtmrp', mrp, { insideModal: true, note: `MRP ${mrp}` });
  const exp = 'xpath=(//ngb-modal-window//input[contains(translate(@id,"EXP","exp"),"xp") or contains(translate(@formcontrolname,"EXP","exp"),"exp")])[1]';
  await app.click(exp, { note: 'Expiry' });
  await app.press('Control+a', { target: exp });
  for (const ch of mmyyyy.replace(/\D/g, '')) await app.press(ch, { target: exp, note: `Expiry ${mmyyyy}` });
  await app.press('Tab');
  const t0 = await bc.mark(app);
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Update")])[last()]', { insideModal: true, note: 'Save' });
  await app.sleep(3);
  const said = await bc.said(app, t0);
  await app.note(`Batch save said: ${said}`);
  await bc.okAlert(app);
  return said;
}

/** Steps 4-5: new sale bill, QA_BATCH_ITEM, batch `b`; the line's MRP and expiry. The bill is left unsaved. */
async function saleLine(app: App, b: string): Promise<{ mrp: string; exp: string }> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.sleep(4);
  if (await os.seen(app, 'Select Party')) await os.pickParty(app, 'Cash Account');
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(3);
  await app.waitText('Closing Qty.', { note: 'the batch window' });
  await app.dblclick(`xpath=(${batchRow(b)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Pick batch ${b}` });
  await app.sleep(3);
  let out = { mrp: '', exp: '' };
  if (!app.failed) {
    const g = await osr.readGrid(app, 'page');
    const row = g.rows.find((r) => Object.values(r).some((v) => v.includes(ITEM)));
    out = { mrp: pick(row, /^m\.?\s*r\.?\s*p/i), exp: pick(row, /^exp/i) };
  }
  await app.note(`Sale row: MRP "${out.mrp}", expiry "${out.exp}"`);
  return out;
}

test('Update batch details (MRP / expiry) from the batch list is reflected in the next sale',
  { tag: ['@TC_CHEM_167', '@p2', '@inventory', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_167', createsData: true });

  try {
    for (const company of COMPANIES) {
      const b = `QAB167${os.freshName('').replace(/_/g, '')}`;
      await test.step(`Precondition (${company}): QA_BATCH_ITEM batch ${b} (the sheet's QA_B_A), expiry 06/2027`, async () => {
        await app.useCompany(company);
        await ensureBatchItem(app);
        await buyBatch(app, { item: ITEM, batch: b, mmyy: '0627', qty: 5, supplier: 'QA_SUPPLIER' });
      });

      await test.step(`1-2 (${company}). Open Master > Inventory Master > Item, find QA_BATCH_ITEM; open its batch list`, async () => {
        await batchList(app);
        await app.assertVisible(`xpath=${batchRow(b)}`, { note: `batch ${b} is in the batch list` });
      });

      await test.step(`3 (${company}). Edit QA_B_A: MRP 105, expiry 09/2027; Save`, async () => {
        const said = await editBatch(app, b, 105, '09/2027');
        if (!app.failed) expect(said, 'no error at save').not.toMatch(/error|invalid/i);
        await bc.closeWindows(app);
      });

      await test.step(`4-5 (${company}). Open Sale > Bill > Create, add QA_BATCH_ITEM, pick QA_B_A; read MRP and expiry; Esc without saving`, async () => {
        const line = await saleLine(app, b);
        await app.screenshot(`TC_CHEM_167_${company.replace(/\W+/g, '_')}`);
        if (!app.failed) expect(os.num(line.mrp), 'Sale row shows MRP 105').toBe(105);
        if (!app.failed) expect(line.exp.replace(/\D/g, ''), 'Sale row shows expiry 09/2027').toMatch(/^(\d{2})?092027$|^0927$/);
        await os.home(app);
      });
    }
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
