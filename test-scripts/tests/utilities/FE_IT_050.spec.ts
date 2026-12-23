// FE_IT_050: Print a purchase bill from the list in a chosen format and save as PDF   (P3, Functional)
// Expected: print preview in the selected format; Save as PDF produces the file.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist (TC_CPUR_085); newest purchase bill (none created). The browser print dialog ('Save as PDF') cannot
// be driven by Playwright: the preview PDF of the chosen format is saved to a file instead (TODO live: confirm that the
// browser print's 'Save as PDF' is the same document).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/purchaseSteps.ts, lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as id from '../../lib/invoiceDesign';
import * as ps from '../../lib/purchaseSteps';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Purchase bill print in a chosen format → Purchase > Bill → Enter → Print → Select Format (another format) → Preview in that format → PDF saved as a file',
  { tag: ['@FE_IT_050', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_050', createsData: false });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await ps.purchaseBillList(app);
  await app.click('xpath=(//div[@role="row"][@row-index="0"]//div[@col-id])[1]', { note: 'Newest purchase bill' });
  await app.press('Enter', { note: 'Open the bill' });
  await app.sleep(5);
  await app.click('xpath=//button[starts-with(@id,"print") and contains(normalize-space(),"Print")]', { note: 'P Print' });
  await app.waitText('Select Format');
  const formats = await id.printFormats(page);
  const chosen = formats.length > 1 ? formats[1] : formats[0];
  await app.note(`Formats [${formats.join(', ')}]; chosen ${chosen}`);
  await page.locator('ngb-modal-window select#format').selectOption({ label: chosen });
  expect(await tpl.selectedFormat(page), 'the chosen format is selected').toBe(chosen);
  await tpl.previewSelected(app);
  const pdf = await tpl.previewPdfInfo(page);
  await app.screenshot('FE_IT_050');
  expect(pdf, 'the preview is a PDF in the chosen format').not.toBeNull();
  // the PDF as a file (stands in for the browser's Save as PDF)
  const file = path.join(app.outDir, `FE_IT_050_${chosen.replace(/\W+/g, '_')}.pdf`);
  const b64 = await page.evaluate(async () => {
    const u = [...document.querySelectorAll('iframe, embed, object')].map((e) => (e as HTMLIFrameElement).src || (e as HTMLObjectElement).data || '').find((s) => s.startsWith('blob:'));
    if (!u) return '';
    const buf = new Uint8Array(await (await fetch(u)).arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  });
  fs.mkdirSync(app.outDir, { recursive: true });
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  expect(fs.statSync(file).size, 'the PDF file was produced').toBeGreaterThan(100);
  await app.note(`PDF saved: ${file}`);
  await id.closePrint(app);
  await ps.leaveBill(app);
});
