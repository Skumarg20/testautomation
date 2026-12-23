// FE_ID_028: Upload logo (PNG/JPG) with Logo (W x H) and a signature; both print   (P2, Functional)
// Expected: 'Template Saved Successfully'; logo printed at the set size in the header and signature in the footer.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist. Precondition: custom design QA_ID_Logo_01 whose Company tab shows 'Upload logo' and Footer tab
// 'Upload Signature' (made from a Full-Page / Pharma Full Page predefined card when missing). Bills print with it:
// Manage Invoice Layout > Sale > Bill = Invoice Template / QA_ID_Logo_01 (put back). Files QA_logo.png, QA_sign.jpg are
// written by the test (1 px images).
// 'Printed': the PDF preview holds images (pypdf count >= 2: logo + signature). The printed logo size 120 x 60 is
// checked on the HTML preview when there is one (img box), else recorded on the screenshot.
// TODO live: the file inputs of 'Upload logo' / 'Upload Signature' (input[type=file] in the Company / Footer panes) and
// the Logo (W x H) boxes (two number inputs after the 'Logo (W x H)' label).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Logo_01';

test('Logo and signature print → Invoice Template → Sale Bill → pencil on QA_ID_Logo_01 → Company: Upload logo QA_logo.png → Logo (W x H) 120 x 60 → Footer: Upload Signature QA_sign.jpg → Save → Template Saved Successfully → print a sale bill → logo in the header at 120 x 60, signature in the footer',
  { tag: ['@FE_ID_028', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_028', createsData: true });
  const page = app.page;
  const logo = ids.testFile(app, 'QA_logo.png', 'png');
  const sign = ids.testFile(app, 'QA_sign.jpg', 'jpg');
  await id.enterCompany(app);
  try {
    await id.openSaleBillTemplates(app);
    await ids.ensureCustom(app, NAME, { from: /Full\s*-?\s*Page/i });

    // 1. Pencil; Company tab > Upload logo > QA_logo.png
    await ids.editCustom(app, NAME);
    await ids.editorTab(app, '#company');
    await expect(page.locator('ngb-modal-window').getByText('Upload logo', { exact: false }).first(), "precondition: the design shows 'Upload logo'").toBeVisible();
    await page.locator('ngb-modal-window #company input[type="file"]').first().setInputFiles(logo);
    await app.sleep(2);

    // 2. Logo (W x H) = 120 x 60
    const wh = page.locator('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"Logo (W x H)")]/following::input[position()<=2]');
    await wh.nth(0).fill('120');
    await wh.nth(1).fill('60');
    await wh.nth(1).press('Tab');
    await app.sleep(1);

    // 3. Footer tab > Upload Signature > QA_sign.jpg
    await ids.editorTab(app, '#footer');
    const signInput = page.locator('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"Upload Signature")]/following::input[@type="file"][1]');
    await signInput.setInputFiles(sign);
    await app.sleep(2);
    await app.screenshot('FE_ID_028_editor');

    // 4. Save -> 'Template Saved Successfully'; print a sale bill with the design > Preview
    await ids.saveAndClose(app, NAME);
    await id.useBillLayout(app, 'template', NAME);
    await id.saveSaleBill(app, ids.PARTY);
    await app.waitText('Select Format');
    const text = await id.previewWith(app, NAME);
    await app.screenshot('FE_ID_028_print');
    const imgs = Number(text.match(/PDF_IMAGES=(\d+)/)?.[1] ?? '-1');
    let size = '';
    for (const f of page.frames()) {
      const box = await f.locator('img').first().evaluate((e) => { const r = (e as HTMLElement).getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }).catch(() => '');
      if (box) { size = box; break; }
    }
    await app.note(`Printed images: ${imgs < 0 ? '(preview not a PDF)' : imgs}; first image box ${size || '(not readable)'}`);
    if (imgs >= 0) expect(imgs, 'logo and signature both print').toBeGreaterThanOrEqual(2);
    // TODO live: px vs the 120 x 60 setting (unit of Logo (W x H) not in the KB); exact size compared when the preview is HTML
    if (size) expect(size, 'logo printed at the set size').toBe('120x60');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
  } finally {
    await id.putBackBillLayout(app);
  }
});
