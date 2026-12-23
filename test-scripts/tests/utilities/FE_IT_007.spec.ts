// FE_IT_007: Concurrent Set as Default by two users on the same company leaves exactly one Sale Bill default   (P2, Edge)
// Expected: only one Sale Bill template is marked default (the last one saved) and both users' Print windows preselect it.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Blocked: second test user needed).
// Module: utilities (Invoice Template). Company QA GST Chemist; user A 'Full-Page', user B 'Chemist Billing'.
// BLOCKED: needs a second MargBooks test user signed in on a second browser (MB_USER2_EMAIL / MB_USER2_PASSWORD, not set up).
// The body is written for when that user exists: user B's steps are marked `user B:` and need a second signed-in context.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Concurrent Set as Default → users A and B open Invoice Template > Sale Bill → A: Full-Page Set as Default, B: Chemist Billing Set as Default at once → both Ctrl+F5 → one default only (the last saved) → both Print windows preselect it → restore',
  { tag: ['@FE_IT_007', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (two users of the same QA company on two browsers)');
  app.meta({ id: 'FE_IT_007', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const was = await tpl.defaultCard(page);
  try {
    // 1-2. user A: Full-Page; user B (second context, TODO live: sign-in of user B) immediately: Chemist Billing
    await tpl.showMore(app);
    await tpl.setAsDefault(app, 'predef', 'Full-Page');
    // user B: await tpl.setAsDefault(appB, 'predef', 'Chemist Billing');
    // 3. reload and open the list again
    await tpl.ctrlF5(app);
    await tpl.openTemplates(app, 'Sale Bill');
    const marked = await page.locator(id.CUSTOM_AREA).locator('.card.print-thumb').filter({ has: page.locator('.checkmark') }).count()
      + await page.locator(id.PREDEF_AREA).locator('.card.print-thumb').filter({ has: page.locator('.checkmark') }).count();
    expect(marked, 'exactly one Sale Bill template is marked default').toBe(1);
    const last = 'Chemist Billing';   // user B saved last
    expect((await tpl.defaultCard(page))?.name, 'the last one saved is the default').toBe(last);
    // 4. each user saves a bill and reads Select Format (user B the same in its own context)
    await tpl.chemistBill(app, tpl.PARTY);
    expect(await tpl.selectedFormat(page)).toBe(last);
    await tpl.leavePrint(app);
  } finally {
    // 5. Restore the original default
    await tpl.putBackDefault(page, 'Sale Bill', was, ['Full-Page']);
  }
});
