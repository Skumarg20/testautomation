// TC_GRBI_081: Predefined print design in Grocery/Billing hides Batch and Expiry and widens Item name   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA GST Grocery, then QA Billing General (the sheet). Reference for 'wider': the same predefined design in
// QA GST Chemist (a batch trade, where Batch and Expiry are shown) - code DesignOneComponent :957-979 adds their widths
// to the item name column.
// Test data the script makes itself: one saved sale bill per company (QA GST Grocery: QA_Party_Debtor, 1 x QA_Item_GST12
// at its M.R.P lot; QA Billing General: a NEW debtor QA_Party_IT_<time> with QA_Item_Exempt - the sheet's QA_Item_GST12
// is a GST-company item).
// The design: the sheet's 'Design One' is the code component; the spec takes the first predefined Sale Bill card that the
// Print window also offers (so the same design is previewed). Nothing is saved in the designer.
// TODO live: item-table header cells in the editor; which predefined card is drawn by DesignOneComponent.
// Expected (sheet): no Batch column and no Expiry column; Item name column is wider by the width of the hidden Batch and
// Expiry columns.
// Destructive: saves two sale bills (one per company) and a party in QA Billing General; settings untouched.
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

const itemW = (l: { t: string; w: number }[]) => l.find((h) => /item|product|description|particular/i.test(h.t))?.w ?? 0;

/** The same predefined design opened in QA GST Chemist (a batch trade): its item-table headers; back to `company` after. */
async function reference(app: App, design: string, company: string): Promise<{ t: string; w: number }[]> {
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  await tpl.showMore(app);
  await tpl.customise(app, 'predef', design);
  const ref = app.failed ? [] : await headers(app.page);
  await app.note(`QA GST Chemist '${design}' item table: ${JSON.stringify(ref)}`);
  await id.closeEditor(app).catch(() => undefined);
  await id.enterCompany(app, company);
  return ref;
}

async function onePass(app: App, company: string, grocery: boolean): Promise<void> {
  let offered: string[] = [];
  let design = '';
  let cols: { t: string; w: number }[] = [];
  await test.step(`1. Log in and open ${company} (precondition: a saved sale bill)`, async () => {
    await id.enterCompany(app, company);
    offered = await savedBill(app, grocery);
  });

  await test.step('2-3. Open Template Management > Invoice Template (route /print-template); Choose document type Sale Bill (the design-card listing opens)', async () => {
    design = await pickPredefined(app, offered);
    await app.note(`${company}: predefined design used: ${design}`);
  });

  await test.step('4. Open a predefined sale invoice design in the designer (Design One)', async () => {
    if (app.failed) return;
    expect(design, 'a predefined Sale Bill design is listed').not.toBe('');
    await tpl.customise(app, 'predef', design);
  });

  await test.step('5. Look at the item-table columns', async () => {
    if (app.failed) return;
    cols = await headers(app.page);
    await app.screenshot(`TC_GRBI_081_${grocery ? 'grocery' : 'billing'}_editor`);
    await app.note(`${company} item table: ${JSON.stringify(cols)}`);
    await id.closeEditor(app);
    const names = cols.map((h) => h.t).join(' | ');
    expect(cols.length, 'the item table headers are read').toBeGreaterThan(0);
    expect(names, 'No Batch column').not.toMatch(/batch/i);
    expect(names, 'No Expiry column').not.toMatch(/exp/i);
    const ref = await reference(app, design, company);
    if (app.failed) return;
    const gone = ref.filter((h) => /batch|exp/i.test(h.t)).reduce((s, h) => s + h.w, 0);
    expect(gone, 'the reference (same design in QA GST Chemist) shows Batch / Expiry').toBeGreaterThan(0);
    expect(itemW(cols), 'Item name column wider than with Batch and Expiry').toBeGreaterThan(itemW(ref));
    expect(Math.abs(itemW(cols) - itemW(ref) - gone), 'Item name column is wider by the width of the hidden Batch and Expiry columns').toBeLessThan(5);
  });

  await test.step('6. Preview a saved sale bill with that design', async () => {
    if (app.failed) return;
    const text = await previewSaved(app, design);
    await app.screenshot(`TC_GRBI_081_${grocery ? 'grocery' : 'billing'}_preview`);
    expect(text, 'No Batch column in the print').not.toMatch(/\bbatch\b/i);
    expect(text, 'No Expiry column in the print').not.toMatch(/\bexp(iry)?\b/i);
    await tpl.leavePrint(app);
  });
}

test('Predefined print design in Grocery/Billing hides Batch and Expiry and widens Item name',
  { tag: ['@TC_GRBI_081', '@p2', '@sales', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_081', createsData: true });
  try {
    await onePass(app, 'QA GST Grocery', true);
    await test.step('7. Repeat in QA Billing General', async () => {
      await onePass(app, 'QA Billing General', false);
    });
  } finally {
    await app.cleanup(async () => {
      await id.closeEditor(app).catch(() => undefined);
      await id.leaveSaleBill(app);
    });
  }
});
