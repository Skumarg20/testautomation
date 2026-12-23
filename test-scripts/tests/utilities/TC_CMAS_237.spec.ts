// TC_CMAS_237: Utilities & Tools shows Data Backup (do not start it)   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: backend/knowledge/masters_admin.yaml (Utilities & Tools = /mb/utillity-menu, entry "Data Backup (/setup/backup)"),
//   lib/outstandingReportSteps.utilityEntryShown (same route). The page is opened by its route (the left-menu icon's page).
// Company: QA Billing General (sheet). Test data: none.
// Safety: Data Backup is NEVER clicked (it sends an OTP and e-mails). Every request whose address mentions OTP or backup is
//   recorded, and the test fails if one was made ("No OTP is sent").
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';

test('Utilities & Tools shows Data Backup (do not start it)',
  { tag: ['@TC_CMAS_237', '@p3', '@utilities', '@data_backup'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_237', createsData: false });
  const page = app.page;
  const otp: string[] = [];
  const watch = (r: Request) => { if (/otp|backup/i.test(new URL(r.url()).pathname)) otp.push(`${r.method()} ${r.url()}`); };
  page.context().on('request', watch);
  try {
    await test.step('1. Open the dashboard', async () => {
      await app.useCompany(COMPANY);
      await os.home(app);
    });
    await test.step("2. Click 'Utilities & Tools'", async () => {
      await app.goto('/mb/utillity-menu');
      await app.sleep(4);
      expect(page.url(), 'Utilities & Tools page').toContain('/mb/utillity-menu');
    });
    await test.step('3. Look at the list of tools', async () => {
      await app.screenshot('TC_CMAS_237_tools');
      await expect(page.getByText('Invoice Template', { exact: true }).first(), 'the tools are listed').toBeVisible();
    });
    await test.step("4. Find the 'Data Backup' entry; do not click it", async () => {
      await expect(page.getByText('Data Backup', { exact: true }).first(), "The 'Data Backup' entry is shown in Utilities & Tools").toBeVisible();
    });
    await test.step('5. Close with Esc', async () => {
      await app.press('Escape');
      await app.sleep(2);
      expect(page.url(), 'Data Backup was not opened').not.toContain('/setup/backup');
      expect(otp, 'No OTP is sent (no OTP / backup request)').toEqual([]);
    });
  } finally {
    page.context().off('request', watch);
  }
  await os.home(app);
});
