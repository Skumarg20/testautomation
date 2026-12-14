// FE_ID_001: Invoice Design opens Manage Template only after the service-provider password; Cancel returns to the Dashboard
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps"; "Proper - matches the software")
// Module: utilities (Invoice Designer)   Priority: p2   Type: Negative
// Preconditions: signed in to a QA company; Invoice Design not yet opened in this browser session (sessionStorage isSessionExpired not set)
// Test data: service-provider password = the current date as yyyyMMdd (computed, never written here); wrong password QA_wrong_123
// Expected: without the password Manage Template does not load and the user goes to /dashboard; with it the Report Type list
//           loads; in the same session the password window is not shown again. Wrong-password message: recorded in the step log.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

test('Invoice Design access gate → open Invoice Design → wrong password QA_wrong_123 → Esc → Dashboard → correct password → Report Type list loads → open again → no password window',
  { tag: ['@FE_ID_001', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_001', createsData: false });
  const page = app.page;
  await id.enterCompany(app);
  // Precondition: a session in which Invoice Design was not opened yet
  await page.evaluate(() => sessionStorage.removeItem('isSessionExpired'));

  // 1. Open Utilities & Tools > Invoice Design
  await app.goto('/setup/managetemplate');
  await app.waitText('Only For Service Provider');
  await app.assertVisible(id.GATE_INPUT);

  // 2. Wrong password
  await page.locator(id.GATE_INPUT).fill('QA_wrong_123');
  await page.locator(id.GATE_INPUT).press('Enter');
  await app.sleep(3);
  const msg = (await page.locator('.toast-message, .swal2-popup, validation-message .errowMsgNew:visible').allInnerTexts()).join(' | ').trim();
  await app.note(`Wrong password: message shown = "${msg || '(none - the password window just stays open)'}"`);
  // Manage Template did not open: the password window is still there and the session is not unlocked
  await app.assertVisible(id.GATE_INPUT);
  expect(await page.evaluate(() => sessionStorage.getItem('isSessionExpired')), 'wrong password must not unlock the session').toBeNull();

  // 3. Open Invoice Design again and Cancel / close the window (Esc)
  await page.keyboard.press('Escape');
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  await app.goto('/setup/managetemplate');
  await app.waitText('Only For Service Provider');
  await page.keyboard.press('Escape');
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  expect(await page.evaluate(() => sessionStorage.getItem('isSessionExpired'))).toBeNull();

  // 4. Open again, correct password
  await app.goto('/setup/managetemplate');
  await app.waitText('Only For Service Provider');
  await page.locator(id.GATE_INPUT).fill(id.spPassword());
  await page.locator(id.GATE_INPUT).press('Enter');
  await app.assertNotVisible(id.GATE_INPUT);
  await app.waitText('Manage Template');
  await expect(page.locator(`${id.REPORT_TYPE} option`, { hasText: 'Sale Bill' }).first()).toBeAttached({ timeout: 30000 });
  expect(await page.locator(`${id.REPORT_TYPE} option`).count(), 'Report Type list loaded').toBeGreaterThan(5);

  // 5. Leave and open again in the same session: no password window
  await app.goto('/dashboard');
  await app.goto('/setup/managetemplate');
  await app.sleep(4);
  await app.assertNotVisible(id.GATE_INPUT);
  await app.assertVisible(id.REPORT_TYPE);
  await app.screenshot('FE_ID_001');
});
