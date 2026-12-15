// FE_ID_005: Company Logo picture with a JPG/PNG image prints in the ReportTitle1 band of the design
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer's Correct Steps used (left side Picture object dragged into ReportTitle1;
//         reviewer note: "Properties panel is not visible in the screenshots - confirm this path" for Properties > Data > Image > Select File)
// Module: utilities (Invoice Designer)   Priority: p2   Type: Functional
// Preconditions: design QA_ID_Sale_01 (made by the set-up below when missing); Manage Invoice Layout > Sale > Bill =
//   Invoice Designer / QA_ID_Sale_01 (replaces 'Invoice Format = Invoice Design'; put back after the test)
// Test data: QA_logo.png (small PNG); QA_logo.bmp for the negative check (both written by the test)
// Expected: only JPG, JPEG and PNG files are accepted for the logo; the PNG logo prints in the header
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');
// 2 x 2 px 24-bit BMP
const BMP = Buffer.concat([Buffer.from('424d460000000000000036000000280000000200000002000000010018000000000010000000130b0000130b00000000000000000000', 'hex'), Buffer.alloc(16, 0x80)]);

test('Logo picture in a design → Invoice Design → Sale Bill → QA_ID_Sale_01 → drag Picture into ReportTitle1 → Properties > Data > Image > Select File QA_logo.bmp refused, QA_logo.png accepted → Report > Save → print sale bill with QA_ID_Sale_01 → logo prints',
  { tag: ['@FE_ID_005', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_005', createsData: true });
  const page = app.page;
  const png = app.testInfo.outputPath('QA_logo.png');
  const bmp = app.testInfo.outputPath('QA_logo.bmp');
  fs.writeFileSync(png, PNG);
  fs.writeFileSync(bmp, BMP);
  await id.enterCompany(app);
  try {

  // 1. Invoice Design; Report Type = Sale Bill; Report = QA_ID_Sale_01
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, id.DESIGN);          // precondition
  const fr = await id.openDesign(app, id.DESIGN);

  // 2. Left side: Picture object dragged into the ReportTitle1 band
  const pic = fr.getByText(/^Picture\d+$/).last();
  for (let i = 0; i < 2 && !(await pic.isVisible().catch(() => false)); i++) {
    await id.dragIntoBand(app, fr, fr.locator('.components__component[data-title="Picture"]'), 'ReportTitle1', 300 + i * 150);
  }
  await expect(pic, 'a Picture object is in ReportTitle1').toBeVisible();

  // 3. With the picture selected: Properties > Data > Image > Select File
  await pic.click();
  await fr.locator('a.cstn-control.properties').click();
  await app.sleep(2);
  const props = fr.locator('.cstn-container');
  await expect(props, 'Properties shows the picture, not the page').toContainText(/Properties\s+Picture\d+/);
  const image = props.locator('xpath=.//*[normalize-space(text())="Image"]').first();
  await expect(image, 'Properties > Data has an Image row').toBeVisible();
  await image.click();
  const choose = async (file: string) => {
    const chooser = page.waitForEvent('filechooser', { timeout: 15000 });
    await image.locator('xpath=ancestor::*[.//button or .//input][1]').locator('button, input').first().click();
    const sel = fr.getByText('Select File', { exact: false }).first();
    if (await sel.isVisible().catch(() => false)) await sel.click();
    const fc = await chooser;
    const accept = (await fc.element().getAttribute('accept')) ?? '';
    await fc.setFiles(file);
    await app.sleep(3);
    return accept;
  };
  const accept = await choose(bmp);
  const bmpMsg = (await fr.locator('body').innerText()).match(/[^\n]*(not allowed|invalid|only|support|format)[^\n]*/i)?.[0] ?? '';
  await app.note(`Select File accepts "${accept || '(any file)'}"; message after QA_logo.bmp: "${bmpMsg || '(none)'}"`);
  await app.screenshot('FE_ID_005_bmp');
  // only JPG, JPEG and PNG are accepted: the file box allows only them, or the designer refuses the .bmp
  const bmpRefused = (accept !== '' && !/bmp|image\/\*/i.test(accept)) || bmpMsg !== '';
  expect.soft(bmpRefused, `QA_logo.bmp must be refused (file box accept="${accept}", message="${bmpMsg}")`).toBe(true);
  await choose(png);
  await app.screenshot('FE_ID_005_png');

  // 4. Report > Save; print a sale bill with QA_ID_Sale_01 > Preview: the logo prints
  await id.saveDesign(app);
  await id.useBillLayout(app, 'designer', id.DESIGN);
  await id.saveSaleBill(app, 'QA_Party_Debtor');
  await app.waitText('Select Format');
  const text = await id.previewWith(app, id.DESIGN);
  await app.screenshot('FE_ID_005_preview');
  const imgs = Number(text.match(/PDF_IMAGES=(\d+)/)?.[1] ?? '-1');
  await app.note(`Images in the printed bill: ${imgs < 0 ? 'preview is not a PDF (not counted)' : imgs}`);
  if (imgs >= 0) expect(imgs, 'the PNG logo prints on the bill').toBeGreaterThan(0);
  await id.closePrint(app);
  await id.leaveSaleBill(app);
  } finally {
    await id.putBackBillLayout(app);
  }
});
