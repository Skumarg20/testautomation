// TC_CMAS_130: Rate Master > Price List opens the item rate grid with its function keys   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; 28-Dec-2026 Salt Master precondition. Live status: artifacts/tracker_2026-12-28/STATUS.md.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any trade works').
// Price List = Yes is the QA baseline; the spec makes sure of it (the fixture puts any change back).
// Screen: app.openScreen('price_list') = Master > Rate Master > Price List, ready when 'Available Stock' shows
// (masters/TC_CMAS_131). Buttons from backend/knowledge/inventory.yaml 'Price List (Rate Master)': Ledger (F4), Old Rates
// (F6), Substitute (F7), Salt (F8), Agency (F9), Export, Import.
// QUESTION: the Agency caption is 'Company' by default (Control Room 'Agency Master' caption; the Item List shows 'Company
// (F9)'), and Salt Master = No in this company may hide 'Salt (F8)'. The sheet's names are asserted (F9 Agency, F8 Salt).
// Tracker row 513 (Priyanka Dixit, 28-12-2026): "Working fine (Import and export item icon is reverse)" - the icon glyphs are
// swapped; the test finds the icons by their title / tooltip and notes the glyph.
// Test data: none. Not destructive (read only; Salt Master set and put back).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

/** a visible button / link with both the key and the word, e.g. 'F4' and 'Ledger' */
const keyButton = (key: string, word: string) =>
  `xpath=//*[self::button or self::a][contains(normalize-space(.),"${key}")][contains(normalize-space(.),"${word}")]`;
/** an icon or button named Import / Export (title, tooltip or text) */
const icon = (word: string) =>
  `xpath=//*[@title="${word}" or @ngbtooltip="${word}" or @mattooltip="${word}" or @aria-label="${word}" or (self::button and contains(normalize-space(.),"${word}"))]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

test('Rate Master > Price List opens the item rate grid with its function keys → item grid with rate columns → F4 Ledger, F6 Old Rates, F7 Substitute, F8 Salt, F9 Agency → Import and Export icons → no error',
  { tag: ['@TC_CMAS_130', '@p2', '@masters', '@price-list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_130', createsData: false });
  let t0 = 0;

  await test.step('1. Open Master > Rate Master > Price List', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Price List = Yes');
    // F7 Substitute / F8 Salt belong to the Salt master: live 28-Dec-2026 (run p05) with Salt Master = No (this company's
    // baseline) the bar showed only F4 Ledger, F6 Old Rates, F9 Agency, Available Stock, * Shortage Qty. The case lists F8
    // Salt, so the Salt master is a precondition: set here (journaled; the fixture puts the company's value back).
    await app.ensureSetting('Salt Master = Yes');
    await home(app);
    t0 = await pageNow(app.page);
    await app.openScreen('price_list');
  });

  await test.step('2. Wait for the item grid to load', async () => {
    await app.waitText('Available Stock');
    await app.assertVisible('xpath=//div[@role="row"][@row-index="0"][.//div[@col-id]]', { note: 'the grid has item rows' });
  });

  await test.step('3. Read the column headings of the grid (Item, MRP, Cost, Purchase Rate, Rate A ... )', async () => {
    const heads = await app.page.evaluate(async () => {
      const out: string[] = [];
      const v = document.querySelector('.ag-body-viewport, .ag-center-cols-viewport') as HTMLElement | null;
      const grab = () => document.querySelectorAll('.ag-header-cell').forEach((h) => {
        const t = ((h as HTMLElement).innerText || '').trim();
        if (t && !out.includes(t)) out.push(t);
      });
      grab();
      const hv = document.querySelector('.ag-body-horizontal-scroll-viewport') as HTMLElement | null;
      for (const el of [hv, v]) {
        if (!el) continue;
        for (let x = 0; x <= el.scrollWidth + 600; x += 600) { el.scrollLeft = x; await new Promise((r) => setTimeout(r, 250)); grab(); }
        el.scrollLeft = 0;
      }
      return out;
    }).catch(() => [] as string[]);
    await app.note(`Price List columns: ${JSON.stringify(heads)}`);
    if (!app.failed) {
      expect(heads.some((h) => /item|product/i.test(h)), 'a grid of items (an item column)').toBe(true);
      expect(heads.filter((h) => /rate|m\.?r\.?p|cost/i.test(h)).length, 'with rate columns (MRP, Cost, Purchase Rate, Rate A ...)').toBeGreaterThan(1);
    }
  });

  await test.step('4. Read the function-key buttons at the bottom / toolbar', async () => {
    for (const [k, w] of [['F4', 'Ledger'], ['F6', 'Old Rates'], ['F7', 'Substitute'], ['F8', 'Salt'], ['F9', 'Agency']]) {
      await app.assertVisible(keyButton(k, w), { note: `button ${k} ${w} is present` });
    }
  });

  await test.step('5. Look for the Import and Export icons', async () => {
    await app.assertVisible(icon('Import'), { note: 'Import icon is present' });
    await app.assertVisible(icon('Export'), { note: 'Export icon is present' });
    const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
    await app.note(`Messages since opening: ${said || '(none)'}`);
    if (!app.failed) expect(said, 'no error message on open').not.toMatch(/error|wrong|fail|not authori[sz]ed|exception/i);
  });

  await test.step('6. Press Esc to close', async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await home(app);
  });
});
