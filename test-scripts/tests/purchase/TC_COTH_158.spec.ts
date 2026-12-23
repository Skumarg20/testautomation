// TC_COTH_158: Delete an unused mail from the Global Purchase Import list   (P3)
// Source: "Ashutosh Solanki Test Cases.xlsx" tab 18-12-2026 (reviewer column "Validated Manual Test Steps").
// Written 18-Dec-2026. Screen: header button 'Import purchase from Email' -> 'Email List' (Date / Sender / Subject /
// Action, Date filter with Apply) as in TC_COTH_157. KB: MB_Global_Purchase_Import_v1.0 page 7 (last 7 days only,
// delete unused emails).
// Test data: the case needs a test mailbox in Control Room > Email Settings and an unused TEST mail (subject or sender
// with "test" / "QA") from the last 7 days. A mail cannot be created by the script; when no such row is listed the
// case is reported BLOCKED (test data) and nothing is deleted - real mails of the company are never touched.
import { test, expect } from '../../lib/fixtures';

const ROWS = 'xpath=//div[contains(@class,"ag-center-cols-container")]//div[@role="row"]';

test('Delete an unused mail from the Global Purchase Import list → Email List → Date Filter last 7 days, Apply → unused test mail row → delete icon, confirm → refresh → row gone, other mails stay',
  { tag: ['@TC_COTH_158', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_158', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');

  await test.step("1. Open the Global Purchase Import mail list ('Import Purchase from Email')", async () => {
    await app.click('xpath=//*[@title="Import purchase from Email"]', { note: 'Header button Pur. Import' });
    await app.waitText('Email List');
    await app.sleep(3);
  });

  await test.step('2. Set the Date Filter within the last 7 days', async () => {
    await app.click('xpath=//button[normalize-space()="Apply"]', { note: 'Date filter (default = last days): Apply' });
    await app.sleep(4);
    await app.screenshot('TC_COTH_158_list');
  });

  const rowsText = async () => (await app.page.locator(ROWS).allInnerTexts().catch(() => [] as string[]))
    .map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  let before: string[] = [];
  let target = '';
  await test.step('3. Find the unused test mail row (Date, Sender, Subject)', async () => {
    before = await rowsText();
    await app.note(`Email List rows (${before.length}): ${before.slice(0, 10).join(' || ') || '(none)'}`);
    target = before.find((t) => /\btest\b|\bQA\b/i.test(t)) || '';
  });
  test.skip(!target, `BLOCKED (test data): no unused test mail in the Email List of the last 7 days (${before.length} row(s)); a test mailbox with a test mail is needed`);

  await test.step('4. Click its delete icon and confirm', async () => {
    const idx = before.indexOf(target);
    const row = app.page.locator(ROWS).nth(idx);
    await row.locator('xpath=.//*[contains(@class,"delete") or contains(@title,"Delete") or contains(@class,"trash")]').first().click();
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirm delete' });
    await app.sleep(3);
  });

  await test.step('5. Refresh the list', async () => {
    await app.page.reload();
    await app.sleep(5);
    await app.waitText('Email List');
    await app.click('xpath=//button[normalize-space()="Apply"]', { optional: true });
    await app.sleep(4);
    const after = await rowsText();
    await app.screenshot('TC_COTH_158_after');
    expect(after, 'the deleted mail row is not offered again after refresh').not.toContain(target);
    for (const other of before.filter((t) => t !== target)) expect(after, `other mail stays: ${other.slice(0, 60)}`).toContain(other);
  });

  await app.cleanup(async () => {
    await app.goto('/dashboard');
  });
});
