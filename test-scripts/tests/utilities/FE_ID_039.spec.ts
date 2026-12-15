// FE_ID_039: Dot-matrix (pre-printed) design: Save without a background image is refused   (P2, Negative)
// Expected: warning 'Please upload image before saving format!'; nothing saved.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / DMP editor)
// Company QA GST Chemist. Precondition: a Sale Bill design with isDMP = 1 (opens the dot-matrix editor with Rows/Cols,
// Upload Invoice, Resize). TODO live: which card is a DMP design - looked up by a card name with 'DMP' / 'Dot' / 'Pre'
// (predefined or custom); the DMP editor's Save button (a 'Save' button in the modal).
// 'Nothing saved' = no PrintTemplate/SaveUpdateprint request.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const DMP = /DMP|Dot\s*Matrix|Pre-?\s*Printed/i;

test('DMP design without a background image → Invoice Template → Sale Bill → pencil on a DMP design → Save without Upload Invoice → Please upload image before saving format! → nothing saved',
  { tag: ['@FE_ID_039', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_039', createsData: false });
  const page = app.page;
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);

  // 1. Pencil on the DMP design
  const card = page.locator(`${id.CUSTOM_AREA}, ${id.PREDEF_AREA}`).locator('.card.print-thumb').filter({ has: page.locator('.card-footer', { hasText: DMP }) }).first();
  expect(await card.count(), 'precondition: a Sale Bill DMP (dot-matrix) design is offered').toBeGreaterThan(0);
  await card.locator('a[title="Customise"]').click();
  await app.waitText('Upload Invoice');
  await app.sleep(2);

  // 2. Without uploading the invoice image: Save
  let posted = false;
  const onReq = (r: import('@playwright/test').Request) => { if (/SaveUpdateprint/i.test(r.url())) posted = true; };
  page.on('request', onReq);
  await page.locator('ngb-modal-window').getByRole('button', { name: /^\s*Save\s*$/ }).first().click();
  await app.waitText('Please upload image before saving format!');
  await app.sleep(2);
  page.off('request', onReq);
  await app.screenshot('FE_ID_039');
  expect(posted, 'nothing is saved').toBe(false);
  await page.keyboard.press('Escape');
  await page.locator('ngb-modal-window #btnYes').last().click({ timeout: 2000 }).catch(() => undefined);
});
