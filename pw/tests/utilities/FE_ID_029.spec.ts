// FE_ID_029: Logo upload refuses a non-PNG/JPG file and a file over the size limit   (P3, Negative)
// Expected: the GIF is not taken as the logo (only image/png, image/jpg, image/jpeg are accepted); the oversized PNG shows
//           the invalid-file-size warning (AlertMsg.invalidFileSize) and is not applied.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom design QA_ID_Logo_01 with Upload logo (made when missing). Files written by the test:
// QA_logo.gif (1 px) and QA_big.png (~5 MB; the limit FileUploadAttribute.fileSize is not in the KB). Nothing is saved.
// 'Taken as the logo' = the logo image of the editor preview changes (its src).
// TODO live: the warning texts (no text in the KB: a message is expected for the big file, the check is 'size' or
// 'invalid' in it); the logo file input and the preview logo element (#innerHTMLParent img).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Logo_01';

test('Logo upload refuses GIF and oversized files → Invoice Template → Sale Bill → pencil on QA_ID_Logo_01 → Upload logo QA_logo.gif → not taken → Upload logo QA_big.png (~5 MB) → invalid file size warning → not applied → close without saving',
  { tag: ['@FE_ID_029', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_029', createsData: false });
  const page = app.page;
  const gif = ids.testFile(app, 'QA_logo.gif', 'gif');
  const big = ids.testFile(app, 'QA_big.png', 'big-png');
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);
  await ids.ensureCustom(app, NAME, { from: /Full\s*-?\s*Page/i });
  await ids.editCustom(app, NAME);
  await ids.editorTab(app, '#company');
  const input = page.locator('ngb-modal-window #company input[type="file"]').first();
  const logoSrc = async () => (await page.locator('ngb-modal-window #innerHTMLParent img').first().getAttribute('src').catch(() => '')) ?? '';
  const before = await logoSrc();

  // 1. Upload logo > QA_logo.gif: not taken
  const accept = (await input.getAttribute('accept')) ?? '';
  let since = await ids.now(app);
  await input.setInputFiles(gif);
  await app.sleep(2);
  const gifSaid = await ids.messagesSince(app, since);
  await app.note(`Logo file box accept="${accept}"; after the GIF the app said "${gifSaid || '(nothing)'}"`);
  expect(await logoSrc(), 'the GIF is not taken as the logo').toBe(before);

  // 2. Upload logo > QA_big.png: invalid-file-size warning, not applied
  since = await ids.now(app);
  await input.setInputFiles(big);
  await app.sleep(3);
  const bigSaid = await ids.messagesSince(app, since);
  await app.screenshot('FE_ID_029');
  await app.note(`After the 5 MB PNG the app said "${bigSaid || '(nothing)'}"`);
  expect(bigSaid, 'the invalid-file-size warning is shown').toMatch(/size|invalid|large|exceed/i);
  expect(await logoSrc(), 'the oversized PNG is not applied').toBe(before);
  await id.closeEditor(app);
});
