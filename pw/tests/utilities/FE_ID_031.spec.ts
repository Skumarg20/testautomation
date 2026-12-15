// FE_ID_031: Change paper size / orientation and save; preview and print use the new page box   (P2, Functional)
// Expected: the saved design keeps the chosen paper size; landscape designs are stored with a 12.25in x 8in page box,
//           portrait 8.7in x 11in; the print follows it.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom design QA_ID_Paper_01 (DesignOne; made when missing). Bills print with it: Manage
// Invoice Layout > Sale > Bill = Invoice Template / QA_ID_Paper_01 (put back).
// Page box of the print: the PDF page size (pypdf mediabox, points / 72 = inches). Portrait 8.7 x 11, landscape 12.25 x 8.
// TODO live: the paper size and orientation controls (setPaperSize: select[name="paperSize"] / an orientation select or
// radio with 'Landscape'); option labels 'A5' / 'Landscape'.
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Paper_01';

/** Page size (inches) of the PDF shown in the open preview, or null. */
async function pdfPageInches(page: Page, out: string): Promise<[number, number] | null> {
  for (const f of page.frames()) {
    if (!f.url().startsWith('blob:')) continue;
    const b64 = await page.evaluate(async (u) => {
      const buf = new Uint8Array(await (await fetch(u)).arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    }, f.url()).catch(() => '');
    if (!b64) continue;
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
    try {
      const r = execFileSync('python', ['-I', '-c', 'import sys,pypdf\np=pypdf.PdfReader(sys.argv[1]).pages[0].mediabox\nprint(float(p.width)/72, float(p.height)/72)', out], { encoding: 'utf-8' }).trim().split(/\s+/).map(Number);
      return [r[0], r[1]];
    } catch { /* not a PDF */ }
  }
  return null;
}

async function setPaper(app: import('../../lib/app').App, what: 'A5' | 'Landscape'): Promise<void> {
  const page = app.page;
  if (what === 'A5') {
    await page.locator('ngb-modal-window select[name="paperSize"], ngb-modal-window select[formcontrolname="paperSize"]').first().selectOption({ label: 'A5' });
  } else {
    const sel = page.locator('ngb-modal-window select[name="orientation"], ngb-modal-window select[formcontrolname="orientation"]').first();
    if (await sel.count()) await sel.selectOption({ label: 'Landscape' });
    else await page.locator('ngb-modal-window').getByText('Landscape', { exact: true }).first().click();
  }
  await app.sleep(1.5);
}

test('Paper size and orientation → Invoice Template → Sale Bill → pencil on QA_ID_Paper_01 → paper A5 → Save → print → A5 kept → pencil → Landscape → Save → print page box 12.25in x 8in',
  { tag: ['@FE_ID_031', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_031', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await id.openSaleBillTemplates(app);
    await ids.ensureCustom(app, NAME);
    await id.useBillLayout(app, 'template', NAME);

    for (const what of ['A5', 'Landscape'] as const) {
      await id.openSaleBillTemplates(app);
      await ids.editCustom(app, NAME);
      await setPaper(app, what);
      await ids.saveAndClose(app, NAME);
      // the saved design keeps the choice
      await ids.editCustom(app, NAME);
      const shown = await page.locator('ngb-modal-window').innerText();
      await app.note(`${what}: editor after reopen shows ${/A5/.test(shown) ? 'A5' : '?'} / ${/Landscape/.test(shown) ? 'Landscape' : '?'}`);
      if (what === 'A5') await expect(page.locator('ngb-modal-window select[name="paperSize"], ngb-modal-window select[formcontrolname="paperSize"]').first(), 'saved paper size').toHaveValue(/a5/i);
      await id.closeEditor(app);
      // print > Preview: the page box
      await id.saveSaleBill(app, ids.PARTY);
      await app.waitText('Select Format');
      await id.previewWith(app, NAME);
      const box = await pdfPageInches(page, app.testInfo.outputPath(`FE_ID_031_${what}.pdf`));
      await app.screenshot(`FE_ID_031_${what}`);
      await app.note(`${what}: printed page box ${box ? `${box[0].toFixed(2)}in x ${box[1].toFixed(2)}in` : '(preview not a PDF)'}`);
      expect(box, 'the print preview is a PDF with a page box').not.toBeNull();
      if (what === 'Landscape') {
        expect(box![0], 'landscape page width 12.25in').toBeCloseTo(12.25, 1);
        expect(box![1], 'landscape page height 8in').toBeCloseTo(8, 1);
      } else {
        // the sheet's rule: portrait designs are stored with an 8.7in x 11in page box
        expect(box![0], 'portrait page width 8.7in').toBeCloseTo(8.7, 1);
        expect(box![1], 'portrait page height 11in').toBeCloseTo(11, 1);
      }
      await id.closePrint(app);
      await id.leaveSaleBill(app);
    }
  } finally {
    await id.putBackBillLayout(app);
  }
});
