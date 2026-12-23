// TC_COTH_146: Alt+O opens Party wise Outstanding   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_COTH_146_<time> (the sheet's QA_Party_Debtor) with
// one pending credit bill of 1,000 (QA_Item_Exempt, os.saleBill), so the report has a known party in it.
// Data notes: company QA GST Billing General (os.COMPANY).
// QUESTION: live (lib/outstandingSteps.ts os.outstanding, 11-Dec-2026) Alt+O opens a page titled 'Outstanding Receivable
// Report' (ledger wise); the sheet expects 'Party wise Outstanding'. The sheet's title is asserted (rule: sheet wins, question raised).
// Not destructive apart from the party and the bill it creates (left in the QA company).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Alt+O opens Party wise Outstanding',
  { tag: ['@TC_COTH_146', '@p2', '@reports', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_146', createsData: true });
  const party = os.freshName('QA_Party_COTH_146');
  let pagesBefore = 0;
  let urlBefore = '';

  await test.step('Precondition: at least one party (QA_Party_Debtor) with a pending bill', async () => {
    await app.useCompany(os.COMPANY);
    await os.saleBill(app, party, 1000, { create: true });
  });

  await test.step('1. Open the dashboard (Alt+H)', async () => {
    await os.home(app);
    expect(new URL(app.page.url()).pathname, 'the dashboard is open').toMatch(/^\/dashboard/);
  });

  await test.step('2. Click an empty area of the dashboard so no field has focus', async () => {
    // the dashboard layout has no known empty spot (a blind click could hit a tile link): the click's purpose - nothing
    // holds the focus - is done by blurring the focused element, then checked
    await app.page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (e && e !== document.body) e.blur(); });
    const focused = await app.page.evaluate(() => { const e = document.activeElement; return e ? e.tagName : ''; });
    expect(focused, 'no text box has focus').not.toMatch(/^(INPUT|TEXTAREA|SELECT)$/);
    pagesBefore = app.page.context().pages().length;
    urlBefore = app.page.url();
  });

  await test.step('3. Press Alt+O', async () => {
    await app.press('Alt+o', { note: 'Alt+O' });
    await app.sleep(4);
  });

  await test.step('4. Read the title of the screen that opens (expect Party wise Outstanding)', async () => {
    await app.screenshot('TC_COTH_146');
    const body = (await app.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
    expect(app.page.url(), 'a report opened (the page moved from the dashboard)').not.toBe(urlBefore);
    expect(app.page.context().pages().length, 'no browser action happens instead (no new tab / window)').toBe(pagesBefore);
    expect(new URL(app.page.url()).origin, 'still inside MargBooks').toBe(new URL(urlBefore).origin);
    // QUESTION: live title is 'Outstanding Receivable Report'; the sheet expects 'Party wise Outstanding'
    expect(body, 'Party wise Outstanding report opens').toMatch(/Party\s*wise\s*Outstanding/i);
    expect(await rs.findParty(app, party), 'the party with the pending bill is listed').toBe(true);
  });

  await test.step('5. Press Esc to close it and return to the dashboard', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    expect(new URL(app.page.url()).pathname, 'Esc returns to the dashboard').toMatch(/^\/dashboard/);
  });

  await os.home(app);
});
