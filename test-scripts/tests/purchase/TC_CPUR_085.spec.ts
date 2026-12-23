// TC_CPUR_085: Print a purchase bill from the list in a chosen format and save as PDF   (P2)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Written 17-Dec-2026 (the 16-Dec conversion skipped it for the Chrome print dialog).
// Company: QA GST Billing General (os.COMPANY; the sheet: any QA company).
// Test data the script makes itself: one purchase bill P085-<time> of QA_Supplier_Reg, QA_Item_GST12 1 x 100 (the
// sheet's 'a saved purchase bill'); deleted in clean-up.
// Screens (live 17-Dec-2026, probe): list row + Enter opens the bill in view with 'P Print' (button#print<n>); Print
// opens the 'Print' window with select#format ('Select Format'), F Preview, P Print (#btn-Print), Whatsapp.
// Chrome's own print dialog (Destination 'Save as PDF') cannot be driven by Playwright: window.print is caught in every
// frame (it is counted, the dialog does not open) and the document the app sends to the printer (a PDF / page in a
// frame or tab) is saved as the PDF file of step 6 (test-results/<test>/TC_CPUR_085.pdf).
// Destructive: saves one purchase bill and deletes it.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Page } from '@playwright/test';
import * as fs from 'fs';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as invoiceDesign from '../../lib/invoiceDesign';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';

/** window.print in this page and every frame it opens: counted, no dialog. */
const PRINT_STUB = () => {
  const w = window as unknown as { __mbPrints?: number; print: () => void; top: Window | null };
  const count = () => {
    try { const t = (w.top || window) as unknown as { __mbPrints?: number }; t.__mbPrints = (t.__mbPrints || 0) + 1; } catch { w.__mbPrints = (w.__mbPrints || 0) + 1; }
  };
  w.print = count;
  new MutationObserver(() => {
    for (const f of [...document.querySelectorAll('iframe')]) {
      try { if (f.contentWindow && (f.contentWindow as unknown as { __stub?: boolean }).__stub !== true) { (f.contentWindow as unknown as { print: () => void; __stub: boolean }).print = count; (f.contentWindow as unknown as { __stub: boolean }).__stub = true; } } catch { /* other origin */ }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
};

/** The PDF the app sent to print: blob / data URLs of frames, embeds and new tabs, as bytes (empty when none). */
async function printedPdf(page: Page, popups: Page[]): Promise<Buffer> {
  for (const pg of [page, ...popups]) {
    const urls = new Set<string>(pg.frames().map((f) => f.url()).filter((u) => /^(blob:|data:application\/pdf)/.test(u)));
    if (/^(blob:|data:application\/pdf)/.test(pg.url())) urls.add(pg.url());
    for (const u of await pg.locator('iframe, embed, object').evaluateAll((es) => es.map((e) => (e as HTMLIFrameElement).src || (e as HTMLObjectElement).data || '')).catch(() => [] as string[])) {
      if (/^(blob:|data:)/.test(u)) urls.add(u);
    }
    for (const u of urls) {
      const b64 = await pg.evaluate(async (url) => {
        const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        return btoa(s);
      }, u).catch(() => '');
      const bytes = Buffer.from(b64, 'base64');
      if (bytes.subarray(0, 4).toString() === '%PDF') return bytes;
    }
  }
  return Buffer.alloc(0);
}

async function makeBill(app: App, inv: string): Promise<void> {
  await td.ensureItem(app, ITEM);
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  await pur.itemLine(app, 0, ITEM, 1, 0, 100);
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully');
  await pur.leaveBill(app);
}

test('Print a purchase bill from the list in a chosen format and save as PDF',
  { tag: ['@TC_CPUR_085', '@p2', '@purchase', '@print'] }, async ({ app }, testInfo) => {
  test.setTimeout(15 * 60_000);
  app.meta({ id: 'TC_CPUR_085', createsData: true });
  const inv = os.freshName('P085').replace('_', '-');
  const page = app.page;
  const popups: Page[] = [];
  let made = false;
  let format = '';
  let text = '';

  try {
    await test.step('Precondition: a saved purchase bill', async () => {
      await app.useCompany(os.COMPANY);
      await makeBill(app, inv);
      made = true;
      await page.context().addInitScript(PRINT_STUB);
      await page.evaluate(PRINT_STUB);
      page.context().on('page', (p) => { popups.push(p); });
    });

    await test.step('1. Open Purchase > Bill', async () => {
      await pur.findBill(app, inv);
    });

    await test.step('2. Press Enter on the bill', async () => {
      await pur.openBill(app, inv);
      await app.assertVisible('button[id^="print"] >> visible=true', { note: "The bill is open with 'P Print'" });
    });

    await test.step('3. Click Print', async () => {
      await app.click('button[id^="print"] >> visible=true', { note: 'P Print' });
      await app.waitText('Select Format');
      await app.sleep(1.5);
    });

    await test.step('4. In Select Format choose a template', async () => {
      const opts = await page.locator('ngb-modal-window select#format').first().evaluate((s) => [...(s as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
      await app.note(`Formats offered: ${JSON.stringify(opts)}`);
      expect(opts.length, 'Select Format offers at least one template').toBeGreaterThan(0);
      format = opts[opts.length - 1];
      await app.select('ngb-modal-window select#format', format, { note: `Format ${format}` });
      await app.screenshot('TC_CPUR_085_format');
    });

    await test.step('5. Click Print', async () => {
      await page.evaluate(PRINT_STUB);
      await app.click('ngb-modal-window #btn-Print', { insideModal: true, note: 'P Print' });
      await app.sleep(10);
      await app.screenshot('TC_CPUR_085_print');
      text = await invoiceDesign.previewText(page);
      for (const p of popups) text += `\n${await p.locator('body').innerText({ timeout: 3000 }).catch(() => '')}`;
      const prints = await page.evaluate(() => (window as unknown as { __mbPrints?: number }).__mbPrints || 0).catch(() => 0);
      await app.note(`print() calls: ${prints}; tabs opened: ${popups.length}; print text: ${text.replace(/\s+/g, ' ').slice(0, 800)}`);
      expect(text, `Print preview shows the bill (${inv}) in the selected format`).toContain(inv.slice(0, 16));
    });

    await test.step("6. In Destination choose 'Save as PDF' and click Save", async () => {
      const pdf = await printedPdf(page, popups);
      const file = testInfo.outputPath('TC_CPUR_085.pdf');
      if (pdf.length) fs.writeFileSync(file, pdf);
      await app.note(`PDF of the print: ${pdf.length} bytes -> ${pdf.length ? file : '(none)'}`);
      expect(pdf.length, 'A PDF file is saved (the document sent to print is a PDF)').toBeGreaterThan(0);
      expect(fs.existsSync(file), 'the PDF file exists').toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      for (const p of popups) await p.close().catch(() => undefined);
      await invoiceDesign.closePrint(app);
      if (made) await pur.deleteBill(app, inv); else await pur.leaveBill(app);
    });
  }
});
