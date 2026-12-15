// FE_ID_038: Template Studio save failure / timeout handling   (P2, Negative; known defects template-studio D2/D3)
// Expected (per code): on a non-success status nothing is shown and Save stays disabled until the editor is reopened; on
//           timeout/error 'Operation timed out or failed:' is shown yet the modal closes and the list refreshes as if
//           saved. Both are known defects - the design must not be reported as saved.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Template Studio)
// Company QA GST Chemist. The failure is made by the test itself (instead of the lead's dev-tools): Playwright answers
// PrintTemplate/SaveUpdateprint with a non-success status (1st save) and holds the request > 25 s then aborts (2nd save).
// The request never reaches the server, so nothing is stored. Design: a studio copy QA_ID_Studio_Fail of the first
// predefined card (never saved). Assertion of 'must not be reported as saved': the name is not in the custom list after
// a page reload.
// TODO live: the shape of the non-success answer (Result<T> envelope with status false assumed).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Studio_Fail';
const SAVE_URL = /PrintTemplate\/SaveUpdateprint/i;

test('Template Studio save failure → pencil on a studio design → change → SaveUpdateprint answered non-success → Save → no message, Save stays disabled → reopen → change → request times out (>25 s) → Save → Operation timed out or failed: → modal closes → list: design not saved',
  { tag: ['@FE_ID_038', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_038', createsData: false });
  const page = app.page;
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);
  await id.deleteCustomCards(app, NAME);
  try {
    // 1. Non-success status
    await page.route(SAVE_URL, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: { status: false, message: 'QA forced failure' }, data: null }) }));
    await ids.editPredefined(app);
    await ids.setTitle(app, 'QA fail 1');
    let since = await ids.now(app);
    await id.saveTemplateAs(app, NAME);
    await app.sleep(5);
    const said1 = await ids.messagesSince(app, since);
    await app.screenshot('FE_ID_038_non_success');
    await app.note(`Non-success answer: the app said "${said1 || '(nothing)'}"; Save disabled: ${await ids.saveButton(page).isDisabled().catch(() => false)}`);
    expect(said1, 'nothing is shown on a non-success status').not.toMatch(/Template Saved Successfully/i);
    await expect(page.locator(ids.TITLE), 'the editor stays open').toBeVisible();
    await expect(ids.saveButton(page), 'Save stays disabled until the editor is reopened').toBeDisabled();
    await id.closeEditor(app);
    await page.unroute(SAVE_URL);

    // 2. Timeout (> 25 s) / error
    await page.route(SAVE_URL, async (r) => { await new Promise((res) => setTimeout(res, 30000)); await r.abort('timedout').catch(() => undefined); });
    await ids.editPredefined(app);
    await ids.setTitle(app, 'QA fail 2');
    since = await ids.now(app);
    await id.saveTemplateAs(app, NAME);
    await app.waitText('Operation timed out or failed', { timeoutMs: 60000 });
    await app.screenshot('FE_ID_038_timeout');
    await app.note(`Timeout: the app said "${await ids.messagesSince(app, since)}"`);
    await expect(page.locator(ids.TITLE), 'the modal closes (known defect D3)').toBeHidden({ timeout: 20000 });
  } finally {
    await page.unroute(SAVE_URL).catch(() => undefined);
  }
  // the design must not be reported as saved: not in the list after a reload
  await app.goto('/dashboard');
  await id.openSaleBillTemplates(app);
  expect(await id.customNames(page), 'the failed design is not saved').not.toContain(NAME);
});
