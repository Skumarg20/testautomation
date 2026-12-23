// TC_GRBI_082: Billing [General]: predefined design has 'DL No.' switched off   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Billing General, then QA GST Grocery (the sheet). Code: DesignOneComponent :1012-1014 (DL No. forced
// false for billing).
// Test data the script makes itself: one saved sale bill per company (QA Billing General: a NEW debtor QA_Party_IT_<time>
// with QA_Item_Exempt; QA GST Grocery: QA_Party_Debtor, 1 x QA_Item_GST12 at its M.R.P lot), to preview.
// The design: the first predefined Sale Bill card that the Print window also offers. Nothing is saved in the designer
// (in QA GST Grocery the DL No. tick is switched on only to prove it is not locked, then the editor is left unsaved).
// TODO live (as FE_ID_045): the DL No. tick is found by its label 'DL No' on the editor's Company tab ('#company').
// Expected (sheet): Billing [General]: DL No. is switched off and is not printed; Supermarket: DL No. is not forced off
// (keeps its own value).
// Destructive: saves two sale bills and a party in QA Billing General; settings and designs untouched.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';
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

const dlTick = (page: Page) => page.locator('xpath=//ngb-modal-window//*[contains(normalize-space(.),"DL No") and not(*)]/ancestor::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"]').first();

async function onePass(app: App, company: string, billing: boolean): Promise<void> {
  let offered: string[] = [];
  let design = '';
  await test.step(`1. Log in and open ${company} (and save a sale bill to preview)`, async () => {
    await id.enterCompany(app, company);
    offered = await savedBill(app, !billing);
  });

  await test.step('2-3. Open Template Management > Invoice Template (route /print-template); Choose document type Sale Bill (the design-card listing opens)', async () => {
    design = await pickPredefined(app, offered);
    await app.note(`${company}: predefined design used: ${design}`);
  });

  await test.step('4. Open a predefined sale invoice design in the designer', async () => {
    if (app.failed) return;
    expect(design, 'a predefined Sale Bill design is listed').not.toBe('');
    await tpl.customise(app, 'predef', design);
  });

  await test.step("5. Find the 'DL No.' setting / field and read its state", async () => {
    if (app.failed) return;
    await ids.editorTab(app, '#company');
    const t = dlTick(app.page);
    await expect(t, "the 'DL No.' setting is on the editor").toBeAttached({ timeout: 10000 });
    const was = await t.isChecked();
    await app.note(`${company}: DL No. is ${was ? 'on' : 'off'}`);
    await app.screenshot(`TC_GRBI_082_${billing ? 'billing' : 'grocery'}_editor`);
    if (billing) {
      expect(was, 'Billing [General]: DL No. is switched off').toBe(false);
      expect(await ids.editorPreview(app.page), 'Billing [General]: DL No. is not printed (editor preview)').not.toMatch(/D\.?\s*L\.?\s*No/i);
    } else {
      // keeps its own value: the tick is not locked off (switched on here only to prove it; the editor is left unsaved)
      if (!was) await t.click({ force: true });
      await app.sleep(1);
      await expect(t, 'Supermarket: DL No. is not forced off').toBeChecked();
    }
    await id.closeEditor(app);
  });

  await test.step('6. Preview a sale bill and look for DL No.', async () => {
    if (app.failed) return;
    const text = await previewSaved(app, design);
    await app.screenshot(`TC_GRBI_082_${billing ? 'billing' : 'grocery'}_preview`);
    await app.note(`${company}: DL No. in the print: ${/D\.?\s*L\.?\s*No/i.test(text)}`);
    if (billing) expect(text, 'Billing [General]: DL No. is not printed').not.toMatch(/D\.?\s*L\.?\s*No/i);
    await tpl.leavePrint(app);
  });
}

test('Billing [General]: predefined design has \'DL No.\' switched off',
  { tag: ['@TC_GRBI_082', '@p3', '@sales', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_082', createsData: true });
  try {
    await onePass(app, 'QA Billing General', true);
    await test.step('7. Repeat in QA GST Grocery', async () => {
      await onePass(app, 'QA GST Grocery', false);
    });
  } finally {
    await app.cleanup(async () => {
      await id.closeEditor(app).catch(() => undefined);
      await id.leaveSaleBill(app);
    });
  }
});
