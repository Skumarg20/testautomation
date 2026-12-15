// FE_ID_040: Dot-matrix: upload pre-printed image needs Rows and Columns; field placement warns on overlapping cells   (P2, Negative)
// Expected: upload with empty/zero Rows or Cols shows the DMP image-size warning (AlertMsg.DMPimagesize) and is ignored;
//           a taken cell gives the browser alert 'Overlapping Columns'; saved row/col positions reload unchanged.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / DMP editor)
// Company QA GST Chemist. Precondition: a DMP design open (custom copy QA_ID_DMP_01 is saved by this test from the first
// DMP card: see FE_ID_039 for how the card is found). Test data: Rows 0 / Cols empty, then Rows 66 Cols 80;
// QA_preprinted.png (written by the test).
// TODO live: Rows / Cols boxes (inputs after the 'Rows' / 'Cols' labels), the 'Upload Invoice' file input, the field
// list rows ('Party Name', 'Bill No.') and the grid cells (td of the pre-printed grid); the DMPimagesize text (not in the
// KB: matched loosely on 'size' / 'row' / 'column'); how a placed field shows its row/col (read from the field row).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const DMP = /DMP|Dot\s*Matrix|Pre-?\s*Printed/i;
const NAME = 'QA_ID_DMP_01';

test('DMP placement → pencil on a DMP design → Rows 0, Cols empty → Upload Invoice QA_preprinted.png → image-size warning, ignored → Rows 66 Cols 80 → upload → Party Name on a cell → Bill No. on the same cell → Overlapping Columns → Bill No. on a free cell → Save → reopen → positions unchanged',
  { tag: ['@FE_ID_040', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_040', createsData: true });
  const page = app.page;
  const img = ids.testFile(app, 'QA_preprinted.png', 'png');
  const m = page.locator('ngb-modal-window').last();
  const box = (label: string) => m.locator(`xpath=.//*[normalize-space(text())="${label}"]/following::input[1]`);
  const upload = () => m.locator('input[type="file"]').first();
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);
  const card = page.locator(`${id.CUSTOM_AREA}, ${id.PREDEF_AREA}`).locator('.card.print-thumb').filter({ has: page.locator('.card-footer', { hasText: DMP }) }).first();
  expect(await card.count(), 'precondition: a Sale Bill DMP design is offered').toBeGreaterThan(0);
  await card.locator('a[title="Customise"]').click();
  await app.waitText('Upload Invoice');
  await app.sleep(2);

  // 1. Rows 0 / Cols empty; Upload Invoice: warning, ignored
  await box('Rows').fill('0');
  await box('Cols').fill('');
  let since = await ids.now(app);
  await upload().setInputFiles(img);
  await app.sleep(2);
  const warn = await ids.messagesSince(app, since);
  await app.note(`Upload with Rows 0 / Cols empty: "${warn || '(nothing)'}"`);
  expect(warn, 'the DMP image-size warning is shown').toMatch(/size|row|col/i);
  expect(await m.locator('td').count(), 'the upload is ignored (no grid drawn)').toBe(0);

  // 2. Rows 66, Cols 80; upload again
  await box('Rows').fill('66');
  await box('Cols').fill('80');
  await upload().setInputFiles(img);
  await app.sleep(3);
  const cells = m.locator('td');
  expect(await cells.count(), 'the 66 x 80 grid is drawn').toBeGreaterThan(100);

  // 3. Party Name on a cell; Bill No. on the same cell -> browser alert 'Overlapping Columns'
  const alerts: string[] = [];
  const onDialog = (d: import('@playwright/test').Dialog) => { alerts.push(d.message()); d.accept().catch(() => undefined); };
  page.on('dialog', onDialog);
  await m.getByText('Party Name', { exact: true }).first().click();
  await cells.nth(85).click();
  await m.getByText('Bill No.', { exact: true }).first().click();
  await cells.nth(85).click();
  await app.sleep(1.5);
  expect(alerts.join(' | '), "a taken cell gives 'Overlapping Columns'").toMatch(/Overlapping Columns/i);

  // 4. Bill No. on a free cell; Save; reopen: positions unchanged
  await m.getByText('Bill No.', { exact: true }).first().click();
  await cells.nth(170).click();
  await app.sleep(1);
  page.off('dialog', onDialog);
  const pos = async () => (await m.innerText()).match(/(Party Name|Bill No\.)[^\n]*\d+[^\n]*/g)?.join(' | ') ?? '';
  const before = await pos();
  await m.locator('input[formcontrolname="name"]').fill(NAME).catch(() => undefined);
  await m.getByRole('button', { name: /^\s*Save\s*$/ }).first().click();
  await app.sleep(5);
  await app.screenshot('FE_ID_040_saved');
  await app.goto('/dashboard');
  await id.openSaleBillTemplates(app);
  const saved = page.locator(`${id.CUSTOM_AREA}, ${id.PREDEF_AREA}`).locator('.card.print-thumb').filter({ has: page.locator('.card-footer', { hasText: new RegExp(`${NAME}|${DMP.source}`, 'i') }) }).first();
  await saved.locator('a[title="Customise"]').click();
  await app.waitText('Upload Invoice');
  await app.sleep(2);
  const after = await pos();
  await app.note(`Field positions: before save [${before}], after reopen [${after}]`);
  expect(after, 'saved row/col positions reload unchanged').toBe(before);
  await page.keyboard.press('Escape');
  await page.locator('ngb-modal-window #btnYes').last().click({ timeout: 2000 }).catch(() => undefined);
});
