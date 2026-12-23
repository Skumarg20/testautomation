// TC_CSAL_149: Bulk print of selected bills with Original and Duplicate copies   (P3)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens reused: credit sale bills from lib/outstandingSteps (live-verified); Control Room 'ASK ORIGINAL/DUPLICATE FOR
// PRINT' and the copies window with 'Original Copy' / 'Duplicate copy' (TC_CSAL_148, passed 19-Nov-2026); Sale Bill list
// print button #btn-Print (lib/invoiceTemplateSteps.printFromList); the preview PDF is read from the page's blob
// frames as lib/invoiceDesign.previewText does (pypdf).
// Test data the script makes itself: a NEW party per run (QA_Party_149_<time>) and three credit sale bills for it
// (QA_Item_Exempt, 100.00 / 150.00 / 200.00); they are deleted at the end.
// Data notes: company QA GST Billing General. window.print is replaced by a counter before printing, so the browser
// print dialog does not block the run ('stop at the browser print dialog (Cancel)').
// QUESTION: whether the bulk print opens a preview PDF in the page or goes straight to the browser print dialog was
// never seen live; the PDF the page holds when print is called is the one counted.
// Destructive: creates a party and three bills, deleted again.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Frame, Page } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const LAST = '(//ngb-modal-window)[last()]';
const listRow = (no: string) => `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;
const STUB_PRINT = `(() => { try { const w = window; const top = w.top || w; if (!w.__mbOrigPrint) w.__mbOrigPrint = w.print; w.print = () => { top.__mbPrints = (top.__mbPrints || 0) + 1; }; } catch (e) {} })()`;
const UNSTUB_PRINT = `(() => { try { if (window.__mbOrigPrint) { window.print = window.__mbOrigPrint; delete window.__mbOrigPrint; } } catch (e) {} })()`;

/** Replace window.print (page and every frame made from now on) by a counter; the returned function puts it back. */
async function stubPrints(page: Page): Promise<() => Promise<void>> {
  const h = (f: Frame) => { f.evaluate(STUB_PRINT).catch(() => undefined); };
  page.on('frameattached', h);
  page.on('framenavigated', h);
  for (const f of page.frames()) h(f);
  await page.evaluate(STUB_PRINT);
  return async () => {
    page.off('frameattached', h);
    page.off('framenavigated', h);
    await page.evaluate(UNSTUB_PRINT).catch(() => undefined);
  };
}

/** Text of every page of the PDF(s) the page holds in blob frames / embeds (one string per page). */
async function pdfPages(page: Page): Promise<string[]> {
  const { execFileSync } = await import('node:child_process');
  const fs = await import('node:fs');
  const nodeOs = await import('node:os');
  const path = await import('node:path');
  const blobs = new Set<string>(page.frames().map((f) => f.url()).filter((u) => u.startsWith('blob:')));
  for (const u of await page.locator('iframe, embed, object').evaluateAll((es) => es.map((e) => (e as HTMLIFrameElement).src || (e as HTMLObjectElement).data || ''))) {
    if (u.startsWith('blob:')) blobs.add(u);
  }
  for (const u of blobs) {
    const b64 = await page.evaluate(async (url) => {
      const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    }, u).catch(() => '');
    if (!b64) continue;
    const file = path.join(nodeOs.tmpdir(), `mb_bulk_${Date.now()}.pdf`);
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    try {
      const out = execFileSync('python', ['-I', '-c', 'import sys,pypdf\nr=pypdf.PdfReader(sys.argv[1])\nprint("\\n<<PAGE>>\\n".join((p.extract_text() or "") for p in r.pages))', file], { encoding: 'utf-8' });
      return out.split('<<PAGE>>');
    } catch { /* not a PDF */ } finally {
      fs.rmSync(file, { force: true });
    }
  }
  return [];
}

/** Tick the copy `label` in the open copies window (left ticked when it already is). */
async function tickCopy(app: App, label: string): Promise<void> {
  const box = app.page.locator(`xpath=${LAST}//*[normalize-space(text())="${label}"]/ancestor-or-self::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"]`).first();
  if (await box.isChecked().catch(() => false)) { await app.note(`${label}: already ticked`); return; }
  await app.click(`xpath=${LAST}//*[normalize-space(text())="${label}"]`, { insideModal: true, note: `Tick ${label}` });
  await app.sleep(1);
  expect(await box.isChecked().catch(() => true), `${label} is ticked`).toBe(true);
}

test('Bulk print of selected bills with Original and Duplicate copies',
  { tag: ['@TC_CSAL_149', '@p3', '@sales', '@print'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_149', createsData: true });
  const party = os.freshName('QA_Party_149');
  const bills: string[] = [];
  let pages: string[] = [];
  let unstub: () => Promise<void> = async () => undefined;

  await test.step('Precondition: Ask Original/Duplicate For Print = Yes; three saved sale bills', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('ASK ORIGINAL/DUPLICATE FOR PRINT = Yes');
    for (const [i, amount] of [100, 150, 200].entries()) bills.push(await os.saleBill(app, party, amount, { create: i === 0 }));
  });

  await test.step('1. Open Sale > Bill (list)', async () => {
    await os.saleBillList(app);
    for (const b of bills) await app.assertVisible(`xpath=${listRow(b)}`, { note: `bill ${b} listed` });
  });

  await test.step('2. Tick the checkboxes of three bills', async () => {
    for (const b of bills) {
      await app.click(`xpath=(${listRow(b)}//*[contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input-wrapper") or @col-id="0"])[1]`, { note: `Tick bill ${b}` });
      await app.sleep(0.8);
    }
    const ticked = await app.page.locator('xpath=//div[@role="row"][contains(@class,"ag-row-selected")]').count();
    expect(ticked, 'three bills are ticked').toBe(3);
  });

  try {
    await test.step("3. Click the 'Print' button", async () => {
      unstub = await stubPrints(app.page);                                  // the page and the print frame made later
      await app.click('#btn-Print', { note: 'Print' });
      await app.sleep(3);
      // a format window may come first (as after a save): its Print button opens the copies window
      if (await os.seen(app, 'Select Format')) await app.click(`xpath=${LAST}//button[contains(normalize-space(),"Print")]`, { insideModal: true, note: 'P Print' });
      await app.waitText('Original Copy');
    });

    await test.step('4. In the Print window tick Original and Duplicate', async () => {
      await tickCopy(app, 'Original Copy');
      await tickCopy(app, 'Duplicate copy');
      await app.screenshot('TC_CSAL_149_copies');
    });

    await test.step("5. Click 'Print' and look at the preview; stop at the browser print dialog (Cancel)", async () => {
      await app.click(`xpath=${LAST}//button[contains(normalize-space(),"Print")]`, { insideModal: true, note: 'Print' });
      for (let i = 0; i < 20 && !pages.length; i++) {
        await app.sleep(2);
        pages = (await pdfPages(app.page)).filter((p) => p.trim());
      }
      await app.screenshot('TC_CSAL_149_preview');
      await app.note(`Print preview: ${pages.length} page(s); print() called ${await app.page.evaluate(() => (window as unknown as { __mbPrints?: number }).__mbPrints || 0)} time(s)`);
      expect(pages.length, 'Preview has 6 pages: 2 copies x 3 bills').toBe(6);
      pages.forEach((p, i) => expect(p, `page ${i + 1} shows its copy name (Original / Duplicate)`).toMatch(/Original|Duplicate/i));
      expect(pages.filter((p) => /Original/i.test(p)).length, '3 pages are Original').toBe(3);
      expect(pages.filter((p) => /Duplicate/i.test(p)).length, '3 pages are Duplicate').toBe(3);
      await app.press('Escape', { optional: true, note: 'Cancel / close the print' });
      await os.home(app);
    });
  } finally {
    await unstub();                                   // window.print back, also after a failure
  }

  await test.step('Clean-up: delete the three test bills', async () => {
    for (const b of bills) {
      const said = await os.deleteBill(app, b);
      expect(said, `bill ${b} is deleted`).not.toMatch(/Can't Delete/i);
    }
    await os.home(app);
  });
});
