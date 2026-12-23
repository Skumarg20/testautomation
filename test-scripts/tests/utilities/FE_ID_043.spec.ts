// FE_ID_043: Download a trade-wise design from the Invoice Design Gallery and install it by Import   (P3, Functional)
// Expected: the Gallery opens only after the password; Download saves a .mrg; after Import the design is available as a
//           custom design.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist. Password: the service-provider password (lib/invoiceDesign spPassword, MB_SP_PASSWORD
// overrides it; the sheet says 'from the lead'). Gallery design: 'A4 Full Page GST Summary' or else the first one shown.
// backend/knowledge/extra/masters_c.yaml: dialog 'Only For Service Provider', password box #galleryPassword, Continue / Cancel;
// trade filter #galleryTrade defaults to the company trade (unverified).
// TODO live: the gallery cards and their Download button; the trade filter's selected text for a chemist company.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

test('Invoice Design Gallery → Download Invoice Design → password dialog → gallery opens only after the password → trade = company trade → design A4 Full Page GST Summary → Download .mrg → Invoice Template → Sale Bill → Import → listed as a custom design',
  { tag: ['@FE_ID_043', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_043', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. /print-template/downloadtemplate: password first
  await app.goto('/print-template/downloadtemplate');
  await app.waitText('Only For Service Provider');
  await expect(page.locator('#galleryPassword'), 'the password is asked first').toBeVisible();
  await page.locator('#galleryPassword').fill(id.spPassword());
  await page.getByRole('button', { name: /Continue/i }).first().click();
  await app.sleep(4);
  await expect(page.locator('#galleryPassword'), 'the password was accepted').toBeHidden({ timeout: 20000 });

  // 2. Trade filter = the company trade; pick a design > Download
  const trade = await page.locator('#galleryTrade').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim() ?? '').catch(() => '');
  await app.note(`Gallery trade filter: "${trade}"`);
  expect(trade, 'the trade filter defaults to the company trade (Chemist / Pharma)').toMatch(/chemist|pharma/i);
  let card = page.locator('.card').filter({ hasText: 'A4 Full Page GST Summary' }).first();
  if (!(await card.count())) card = page.locator('.card').filter({ has: page.getByRole('button', { name: /Download/i }) }).first();
  const design = ((await card.innerText()).split('\n').find((l) => l.trim()) ?? '').trim();
  const dl = page.waitForEvent('download', { timeout: 60000 });
  await card.getByRole('button', { name: /Download/i }).first().click();
  const download = await dl;
  const file = app.testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(file);
  await app.note(`Downloaded "${download.suggestedFilename()}" (${fs.statSync(file).size} bytes) for gallery design "${design}"`);
  expect(download.suggestedFilename(), 'Download saves a .mrg').toMatch(/\.mrg$/i);

  // 3. Invoice Template > Sale Bill > Import the .mrg: available as a custom design
  await id.openSaleBillTemplates(app);
  const before = await id.customNames(page);
  await id.importDesign(app, file);
  await app.goto('/dashboard');
  await id.openSaleBillTemplates(app);
  const after = await id.customNames(page);
  await app.screenshot('FE_ID_043');
  await app.note(`Custom designs: before ${before.length}, after ${after.length}: [${after.join(', ')}]`);
  expect(after.length, 'the imported gallery design is available as a custom design').toBe(before.length + 1);
});
