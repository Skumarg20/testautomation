// TC_GRBI_083: Print design Rate column caption follows the counter-sale default billing rate caption   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Company QA GST Grocery. Code: DesignOneComponent :980-992 (label from CSdefaultBillingRate -> whichRateFromLedger ->
// <rate>Text, or 'Rate').
// Settings (put back by the fixture): CR 180 CSdefaultBillingRate = the Control Room row 'Default Billing Rate for
// Counter Sale' (select#ddl3440, KB; QA GST Grocery baseline A-Rate): run 1 A-Rate, run 2 B-Rate.
// Test data: none made; nothing is saved in the designer. The design is the first predefined Sale Bill card, both runs.
// QUESTION: the sheet marks the CR row names UNVERIFIED and gives no place to set the Rate-A / Rate-B captions ('Sale
//   Rate' / 'Wholesale'); the spec takes them as company data already set (as FE_IT_028) and does not type them.
// QUESTION: 'If no caption is set the header reads Rate' needs a rate with no caption; the sheet has no step for it, so
//   it is not asserted here.
// TODO live: the Rate header cell of the item table in the editor ('#template-parent th', as FE_IT_028).
// Expected (sheet): first run: Rate column header reads 'Sale Rate'; after the change: header reads 'Wholesale'.
// Destructive: changes one setting in the QA company; the fixture puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Invoice Template screens as lib/invoiceTemplateSteps + lib/invoiceDesign (read live 11-Dec-2026, FE_ID_016-018) and
// lib/invoiceDesignSteps (editor tabs, editor preview #innerHTMLParent). Grocery bill as tests/sales/TC_GRBI_086
// (tpl.groceryBill: QA_Party_Debtor, QA_Item_GST12, M.R.P lot); Billing bill as tpl.billingBill (a new debtor, os.ITEM).
// TODO live: the item-table header cells in the editor preview ('#template-parent th', as FE_IT_027).

/** Header cells of the item table in the open editor: text and width on screen. */
async function headers(page: Page): Promise<{ t: string; w: number }[]> {
  return page.locator('ngb-modal-window #template-parent th').evaluateAll((ths) =>
    ths.filter((t) => (t as HTMLElement).offsetWidth > 0).map((t) => ({ t: ((t as HTMLElement).innerText || '').trim(), w: t.getBoundingClientRect().width })))
    .catch(() => [] as { t: string; w: number }[]);
}

/** Precondition 'a saved sale bill': saves one in the open company (Grocery trade: QA_Item_GST12; else os.ITEM) and
 *  returns the formats its Print window offers. */
async function savedBill(app: App, grocery: boolean): Promise<string[]> {
  if (grocery) await tpl.groceryBill(app, { qty: 1 });
  else await tpl.billingBill(app, 100);
  const offered = app.failed ? [] : await id.printFormats(app.page).catch(() => [] as string[]);
  await app.note(`Print window formats: [${offered.join(', ')}]`);
  await tpl.leavePrint(app);
  return offered;
}

/** Invoice Template > Sale Bill: the predefined design to use - the first predefined card that the Print window also
 *  offers (so the same design can be previewed), else the first predefined card. */
async function pickPredefined(app: App, offered: string[]): Promise<string> {
  await tpl.openTemplates(app, 'Sale Bill');
  await tpl.showMore(app);
  const cards = app.failed ? [] : await tpl.names(app.page, 'predef');
  await app.note(`Predefined designs: [${cards.join(', ')}]`);
  const lower = offered.map((o) => o.toLowerCase());
  return cards.find((c) => lower.includes(c.toLowerCase())) ?? cards[0] ?? '';
}

/** The newest saved bill of the open company, printed from the Sale Bill list, previewed with `design`. */
async function previewSaved(app: App, design: string): Promise<string> {
  const bill = await tpl.latestBill(app);
  await tpl.printFromList(app, bill.no);
  if (app.failed) return '';
  const text = await id.previewWith(app, design);
  return tpl.flat(text);
}

const COMPANY = 'QA GST Grocery';
const CR_ROW = 'Default Billing Rate for Counter Sale';

/** Opens the predefined design `design` (Invoice Template > Sale Bill) and returns its Rate column header. */
async function rateHeader(app: App, design: string, shot: string): Promise<string> {
  await tpl.openTemplates(app, 'Sale Bill');
  await tpl.showMore(app);
  await tpl.customise(app, 'predef', design);
  const hs = app.failed ? [] : (await headers(app.page)).map((h) => h.t);
  await app.note(`Item table headers: [${hs.join(' | ')}]`);
  await app.screenshot(shot);
  await id.closeEditor(app).catch(() => undefined);
  return hs.find((h) => /rate|wholesale/i.test(h)) ?? '';
}

test('Print design Rate column caption follows the counter-sale default billing rate caption',
  { tag: ['@TC_GRBI_083', '@p3', '@sales', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_083', createsData: false });
  let design = '';
  try {
    await test.step('1. Log in and open QA GST Grocery (precondition: CSdefaultBillingRate = A-Rate)', async () => {
      await id.enterCompany(app, COMPANY);
      await app.ensureSetting(`${CR_ROW} = A-Rate`);
      await id.toDashboard(app.page);
    });

    await test.step('2-3. Open Template Management > Invoice Template (route /print-template); Choose document type Sale Bill (the design-card listing opens)', async () => {
      design = await pickPredefined(app, []);
      await app.note(`predefined design used: ${design}`);
    });

    await test.step('4-5. Open a predefined sale invoice design; Read the Rate column header', async () => {
      if (app.failed) return;
      expect(design, 'a predefined Sale Bill design is listed').not.toBe('');
      const h = await rateHeader(app, design, 'TC_GRBI_083_A');
      if (app.failed) return;
      expect(h, "First run: Rate column header reads 'Sale Rate'").toBe('Sale Rate');
    });

    await test.step("6. Close; in Control Room set CSdefaultBillingRate = Rate-B and Rate-B caption 'Wholesale'; Save; press Ctrl+F5", async () => {
      await id.toDashboard(app.page);
      await app.setSetting(`${CR_ROW} = B-Rate`);
      await tpl.ctrlF5(app);
    });

    await test.step('7. Open the same predefined design again and read the Rate column header', async () => {
      if (app.failed) return;
      const h = await rateHeader(app, design, 'TC_GRBI_083_B');
      if (app.failed) return;
      expect(h, "After the change: header reads 'Wholesale'").toBe('Wholesale');
    });
  } finally {
    await app.cleanup(async () => {
      await id.closeEditor(app).catch(() => undefined);
      await id.toDashboard(app.page);   // Control Room is reached from the Dashboard for the put-back
    });
  }
});
