// TC_CPUR_114: Purchase Draft list keeps the draft saved today (old auto-hold rows purged)   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (case text only; no old script) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data made: a fresh supplier QA_Sup_CPUR114_<time> (created from Select Party, td.pickOrCreateSupplier) and its
//   purchase bill draft (Invoice No. QA-PD-<time>, QA_Item_GST12 1 x 100) saved with the Draft button today. The draft
//   is deleted in the clean-up when the list offers Delete (every step optional); the supplier stays.
// Data notes: the sheet names QA_Supplier; a fresh supplier makes this run's draft the only row of that party.
//   Company QA GST Billing General (os.COMPANY). Screens as purchase/TC_CPUR_070 (Purchase Draft list, columns
//   billdate / partyname) and purchase/TC_PUR_080 (Draft button btnDraft<n>, live: a new empty bill opens after it).
// QUESTION: the sheet's precondition "a purchase draft saved two days ago (or created with the system date moved
//   back)" cannot be made by the script (the app date is the server's; nothing in lib makes a back-dated draft), and the
//   sheet's first expected result is itself "Product owner to confirm: auto-hold rows older than yesterday are
//   removed". The old (2-day) draft is therefore NOT checked; the rows of the list are logged for the reviewer.
// Destructive: yes (one supplier and one draft made; the draft deleted again).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local helpers
const ITEM = 'QA_Item_GST12';
const draftRow = (party: string) => `xpath=//div[@role="row"][.//div[@col-id="partyname"][normalize-space()="${party}"]]`;

/** Today as dd-mm-yyyy, dd/mm/yyyy or dd.mm.yyyy. */
function todayRe(): RegExp {
  const [d, m, y] = os.todayDash().split('-');
  return new RegExp(`${d}[-/.]${m}[-/.]${y}`);
}

/** Purchase > Purchase Draft (side menu title, letter case ignored as in purchase/TC_CPUR_070). */
async function draftList(app: App): Promise<void> {
  await pur.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and translate(@title,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="purchase draft"]', { note: 'Purchase > Purchase Draft' });
  await app.sleep(3);
}

/** Text of the rows of the open list (outside windows). */
async function listRows(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const by: Record<string, string> = {};
    (document.querySelectorAll('.ag-row[row-index]') as NodeListOf<HTMLElement>).forEach((r) => {
      if (r.closest('ngb-modal-window')) return;
      const k = r.getAttribute('row-index')!;
      by[k] = `${by[k] || ''} ${(r.innerText || '').replace(/\s+/g, ' ')}`.trim();
    });
    return Object.values(by).filter((t) => t);
  }).catch(() => [] as string[]);
}
// ---------------------------------------------------------------- end of local helpers

test('Purchase Draft list keeps the draft saved today → Purchase > Bill (+), supplier, QA_Item_GST12, Draft → Purchase > Purchase Draft → the draft saved today is listed',
  { tag: ['@TC_CPUR_114', '@p3', '@purchase', '@draft'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_114', createsData: true });
  const sup = os.freshName('QA_Sup_CPUR114');
  const inv = `QA-PD-${Date.now().toString().slice(-8)}`;
  let drafted = false;

  try {
    await test.step('1. Open Purchase > Bill (+), the supplier, add QA_Item_GST12, and save it as a draft (fresh draft)', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, ITEM);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, sup);
      await pur.closePendingWindow(app);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 1, 0, 100);
      await app.click('button[id^="btnDraft"] >> visible=true', { note: 'Save as Draft' });
      await app.sleep(4);
      await app.waitText('Select Party', { note: 'Draft kept; a new empty purchase bill opens (live TC_PUR_080)' });
      drafted = true;
      await pur.leaveBill(app);
    });

    await test.step('2. Open Purchase > Purchase Draft', async () => {
      await draftList(app);
      if (!app.failed) expect(app.page.url(), 'the Purchase Draft list').toContain('/purchase/purchasedraft');
    });

    await test.step('3-4. Look for the old (2-day) draft and the fresh draft in the list; note what is listed and what is missing', async () => {
      const rows = await listRows(app);
      await app.note(`Purchase Draft rows (${rows.length}): ${JSON.stringify(rows).slice(0, 1500)}`);
      await app.screenshot('TC_CPUR_114_drafts');
      await app.assertVisible(draftRow(sup), { note: `the draft saved today (${sup}) is listed` });
      const mine = rows.filter((r) => r.includes(sup));
      if (!app.failed) {
        expect(mine.length, 'the fresh draft is listed once').toBe(1);
        expect(mine[0], 'the fresh draft carries today\'s date').toMatch(todayRe());
      }
    });

    await test.step('Expected per PO: explicitly saved drafts stay listed (open the list again)', async () => {
      await draftList(app);
      await app.assertVisible(draftRow(sup), { note: 'the explicitly saved draft is still listed when the list is opened again' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (drafted) {
        await draftList(app);
        await pur.deleteListRow(app, sup, 'partyname');   // every step optional
      }
      await pur.home(app);
    });
  }
});
