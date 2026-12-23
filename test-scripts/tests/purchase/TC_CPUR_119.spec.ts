// TC_CPUR_119: Purchase Challan list shows challan no., date, party, user, amount and supports search   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft case, no robot steps) + backend/config/case_details.json
//   (the sheet steps below, word for word, and the expected results).
// Test data the script makes itself: two purchase challans of QA_Supplier (QA_Item_GST12, Qty 1 and Qty 2 at Rate 100),
//   so "at least two purchase challans exist" holds; the first one's number is the noted challan number. Both are
//   deleted in the clean-up.
// Data notes: company QA GST Billing General (os.COMPANY) as the other challan cases. The column names are matched with
//   the sheet's words (a trailing '.' optional). TODO live: Challan No. box [formcontrolname="entryNo"].
// Destructive: creates and deletes two purchase challans, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local helpers
const SUP = 'QA_Supplier';
const ITEM = 'QA_Item_GST12';

async function challanList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Challan');
  await app.waitText('Purchase Challan List');
  await app.sleep(2);
}

async function createChallan(app: App, want: string, lines: [string, number, number][]): Promise<string> {
  await challanList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await td.pickOrCreateSupplier(app, SUP);
  await pur.closePendingWindow(app);
  if (!app.failed && !(await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '')).trim()) {
    await app.fill('[formcontrolname="entryNo"]', want, { note: `Challan No. ${want} (the box was empty)` });
    await app.press('Enter');
    await app.sleep(1.5);
    await pur.closePendingWindow(app);
  }
  const no = await app.readValue('[formcontrolname="entryNo"]', 'challanNo', { note: 'Challan No.' });
  for (let i = 0; i < lines.length; i++) await pur.itemLine(app, i, lines[i][0], lines[i][1], 0, lines[i][2]);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  return no;
}

/** The open list: its column headers and, per data row, the row's whole text. */
async function listState(app: App): Promise<{ heads: string[]; rows: string[] }> {
  return app.page.evaluate(() => {
    const heads = ([...document.querySelectorAll('.ag-header-cell')] as HTMLElement[])
      .filter((h) => !h.closest('ngb-modal-window')).map((h) => (h.innerText || '').trim()).filter(Boolean);
    const by: Record<string, string> = {};
    (document.querySelectorAll('.ag-row[row-index]') as NodeListOf<HTMLElement>).forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-floating-bottom, .ag-floating-top')) return;
      const k = r.getAttribute('row-index')!;
      by[k] = `${by[k] || ''} ${(r.innerText || '').replace(/\s+/g, ' ')}`.trim();
    });
    return { heads, rows: Object.values(by).filter((t) => t) };
  }).catch(() => ({ heads: [] as string[], rows: [] as string[] }));
}

async function deleteListed(app: App, no: string): Promise<void> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2);
  await pur.deleteListRow(app, no);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Answer a second question (when shown)' });
  await app.sleep(2);
}
// ---------------------------------------------------------------- end of local helpers

test('Purchase Challan list shows challan no., date, party, user, amount and supports search → columns Challan No., Date, Party Name, User ID, Amount + Modify / Delete icons → search the noted number shows only it → clearing shows all again',
  { tag: ['@TC_CPUR_119', '@p3', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_119', createsData: true });
  const made: string[] = [];
  let noted = '';

  try {
    await test.step('Preconditions: at least two purchase challans exist; note one challan number', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, ITEM);
      made.push(await createChallan(app, `PC119A-${os.freshName('x').slice(4)}`, [[ITEM, 1, 100]]));
      made.push(await createChallan(app, `PC119B-${os.freshName('x').slice(4)}`, [[ITEM, 2, 100]]));
      noted = made[0];
      if (!app.failed) {
        expect(made.every((n) => n), 'both challans have a Challan No.').toBe(true);
        expect(made[0], 'the two challans have different numbers').not.toBe(made[1]);
      }
    });

    await test.step('1. Open Purchase > Challan', async () => {
      await challanList(app);
    });

    await test.step("2. Read the column headers of the 'Purchase Challan List'", async () => {
      const { heads } = await listState(app);
      await app.note(`Column headers: ${heads.join(' | ')}`);
      if (!app.failed) {
        for (const [name, re] of [['Challan No.', /^Challan No\.?$/i], ['Date', /^Date$/i], ['Party Name', /^Party Name$/i],
          ['User ID', /^User ID$/i], ['Amount', /^Amount$/i]] as [string, RegExp][]) {
          expect(heads.some((h) => re.test(h)), `column '${name}' is shown`).toBe(true);
        }
      }
      await app.assertVisible(`xpath=${pur.listRow(noted)}//button[contains(@class,"edit") or starts-with(@id,"Grideditbtn") or @title="Modify"]`, { note: 'Modify icon on the row' });
      await app.assertVisible(`xpath=${pur.listRow(noted)}//button[contains(@class,"delete") or starts-with(@id,"Griddeletebtn") or @title="Delete"]`, { note: 'Delete icon on the row' });
    });

    await test.step('3-4. Type the noted challan number in the Search box; look at the rows', async () => {
      await app.fill('#SearchBox >> visible=true', noted, { note: `Search ${noted}` });
      await app.sleep(2.5);
      const { rows } = await listState(app);
      await app.note(`Rows after the search: ${JSON.stringify(rows)}`);
      await app.screenshot('TC_CPUR_119_search');
      if (!app.failed) {
        expect(rows.length, 'search shows only one challan').toBe(1);
        expect(rows[0], `the row is challan ${noted}`).toContain(noted);
      }
    });

    await test.step('5. Clear the search', async () => {
      await app.press('Control+a', { target: '#SearchBox >> visible=true' });
      await app.press('Backspace', { target: '#SearchBox >> visible=true', note: 'Clear the search box' });
      await app.sleep(2.5);
      const { rows } = await listState(app);
      await app.note(`Rows after clearing the search: ${rows.length}`);
      if (!app.failed) {
        expect(rows.length, 'clearing the search shows all challans again (more than the one found)').toBeGreaterThanOrEqual(2);
        for (const n of made) expect(rows.some((r) => r.includes(n)), `challan ${n} is listed again`).toBe(true);
      }
    });
  } finally {
    await app.cleanup(async () => {
      if (!made.some((n) => n)) return;
      await os.home(app);
      await challanList(app);
      for (const n of made.filter((x) => x)) await deleteListed(app, n);
      await os.home(app);
    });
  }
});
