// TC_CHEM_214: Regression MB-36997: batch window shows the real supplier and bill of the batch   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item per run (QA_SUP_ITEM_<time>) with
//  - batch QA_B_SUP bought from QA_Supplier_Reg, and
//  - batch QA_B_OTH bought from QA_Supplier (the 'different supplier'),
// both with lib/testData.buyBatch (created suppliers when missing). buyBatch numbers each supplier bill QA-DATA-<batch>,
// so the bill of QA_B_SUP is 'QA-DATA-QA_B_SUP' (cut to 16 characters: 'QA-DATA-QA_B_SUP').
// QUESTION: the sheet names the bill QA-P-009; the script asserts the bill number it made itself (QA-DATA-QA_B_SUP).
// Data notes: the details toggle of the batch window (showHideItemBillDetails / ShowMoreDetails) was never recorded:
// it is clicked by its caption 'More Details' / 'Bill Details' (TODO live).
// Destructive: two purchase bills and one item are created in QA Chemist (kept as QA data); no sale is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as id from '../../lib/invoiceDesign';

const CO = 'QA Chemist';
const SUP = 'QA_Supplier_Reg';
const OTHER = 'QA_Supplier';
const B_SUP = 'QA_B_SUP';
const B_OTH = 'QA_B_OTH';
const BILL_SUP = `QA-DATA-${B_SUP}`.slice(0, 16);
const ROW = (b: string) => `xpath=(//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]//div[@col-id="batchName"])[1]`;
const DETAILS = 'xpath=(//ngb-modal-window//*[self::button or self::a or self::span][contains(normalize-space(.),"More Details") or contains(normalize-space(.),"Bill Details")])[1]';

/** Text of the batch window (details panel included). */
async function windowText(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
}

/** Text of the details part of the batch window: the window text without its batch grid. */
async function detailsText(app: App): Promise<string> {
  return String(await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop() as HTMLElement | undefined;
    if (!m) return '';
    const c = m.cloneNode(true) as HTMLElement;
    c.querySelectorAll('.ag-root').forEach((g) => g.remove());
    return (c.textContent || '').replace(/\s+/g, ' ');
  }));
}

test('Regression MB-36997: batch window shows the real supplier and bill of the batch → QA Chemist → new item: batch QA_B_SUP from QA_Supplier_Reg, batch QA_B_OTH from QA_Supplier → Sale Bill, item → batch QA_B_SUP details: QA_Supplier_Reg and its bill → other batch: its own supplier, not QA_Supplier_Reg',
  { tag: ['@TC_CHEM_214', '@p3', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_214', createsData: true });
  const item = os.freshName('QA_SUP_ITEM');
  let supText = '';

  await app.useCompany(CO);
  await td.ensureItem(app, item);
  await td.buyBatch(app, { item, batch: B_SUP, mmyy: '1228', qty: 5, supplier: SUP });
  await td.buyBatch(app, { item, batch: B_OTH, mmyy: '1128', qty: 5, supplier: OTHER });
  await os.home(app);

  try {
    await test.step('1. Open Sale > Bill and press F2 (or click Create): a new Sale Bill tab opens with Party Name = Cash Account', async () => {
      await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
      await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
      await app.press('Enter');
      await app.sleep(2);
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party Name = Cash Account' });
    });

    await test.step('2. Product Enter, pick QA_SUP_ITEM', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Product Enter: Select Item' });
      await app.waitText('Total no of items');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
      await app.waitText('Closing Qty.', { note: 'Batch window' });
      await app.sleep(1.5);
    });

    await test.step('3. In the batch window highlight QA_B_SUP', async () => {
      await app.click(ROW(B_SUP), { insideModal: true, note: `Highlight ${B_SUP}` });
      await app.sleep(1);
    });

    await test.step('4. Open the batch bill details (show item bill details / More Details)', async () => {
      await app.click(DETAILS, { insideModal: true, note: 'More Details (TODO live: caption)' });
      await app.sleep(2);
    });

    await test.step('5. Read supplier and bill no.', async () => {
      await app.screenshot('TC_CHEM_214_sup');
      if (app.failed) return;
      supText = await detailsText(app);
      await app.note(`Details of ${B_SUP}: ${supText.slice(0, 400)} || window: ${(await windowText(app)).slice(0, 300)}`);
      expect(supText, `${B_SUP} shows supplier ${SUP}`).toContain(SUP);
      expect(supText, `${B_SUP} shows its bill ${BILL_SUP} (sheet: QA-P-009, see QUESTION)`).toContain(BILL_SUP);
    });

    await test.step('6. Highlight the other batch and read its supplier', async () => {
      await app.click(ROW(B_OTH), { insideModal: true, note: `Highlight ${B_OTH}` });
      await app.sleep(2);
      await app.screenshot('TC_CHEM_214_other');
      if (app.failed) return;
      const t = await detailsText(app);
      await app.note(`Details of ${B_OTH}: ${t.slice(0, 400)}`);
      expect(t, `${B_OTH} shows its own supplier ${OTHER}`).toMatch(new RegExp(`\\b${OTHER}\\b(?!_)`));
      expect(t, `${B_OTH} does not show ${SUP}`).not.toContain(SUP);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('7. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
