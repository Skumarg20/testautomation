// TC_SUP_010: Click Create/F2, or press F2 on the list   (P2; scenario SH-10)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_modal.py (create-ticket
// .component.html:1-158: #Main_Disposition, #Sub_Disposition, #ticket-support (Problem Type), #Description, #fileName,
// attach button title "Attachment"); "Create/F2", F2, "Create Ticket" and #Description as TC_SUP_017/019 use them live.
// Test data: none made. The window is only opened and closed; the real ticket list is only read. Any support-desk
// write (MargSupport/Save ...) / OTP / SMS / mail / WhatsApp request is aborted and fails the test ("nothing is saved").
// Not destructive (the YAML's destructive: true is the import default; nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Locator, Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

/** the label text of a field's form-group in the modal (labels have no `for`) */
async function labelOf(modal: Locator, id: string): Promise<string> {
  const group = modal.locator('.form-group').filter({ has: modal.locator(id) }).first();
  return (await group.innerText()).replace(/\s+/g, ' ').trim();
}

test('Click Create/F2, or press F2 on the list → "Create Ticket": Main Disposition * (focused), Sub Disposition *, Problem Type *, Description, Attachment; Save + Close; nothing saved',
  { tag: ['@TC_SUP_010', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_010', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const modal = page.locator('ngb-modal-window').filter({ hasText: 'Create Ticket' });
  const guard = await guardSends(page);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });

    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await page.locator('a[title="Help"]').first().click();
      await expect(drawer.getByText(/^\s*Help\s*\?\s*$/).first(), 'the Help drawer is open').toBeInViewport({ timeout: 15000 });
    });

    await test.step('3. In the Help drawer, Support section, click "Raise ticket"', async () => {
      await drawer.getByText('Raise ticket', { exact: true }).first().click();
    });

    await test.step('4. Wait for the "Support Ticket" screen (URL /support/support-ticket) and its ticket grid to load', async () => {
      await expect(page).toHaveURL(/\/support\/support-ticket/, { timeout: 60000 });
      await expect(page.getByRole('heading', { name: 'Support Ticket', exact: true })).toBeVisible({ timeout: 60000 });
      await expect(page.locator('#supportTicket')).toBeVisible({ timeout: 60000 });
    });

    await test.step('5. Click the "Create/F2" button', async () => {
      await page.getByRole('button', { name: 'Create/F2' }).click();
      await expect(modal, 'the "Create Ticket" window opens').toBeVisible({ timeout: 30000 });
    });

    await test.step('6. Look at the window title, fields and buttons', async () => {
      await expect(modal.getByText('Create Ticket', { exact: true }).first(), 'title "Create Ticket"').toBeVisible();
      expect(await labelOf(modal, '#Main_Disposition'), 'Main Disposition is required (*)').toMatch(/Main Disposition\s*\*/);
      expect(await labelOf(modal, '#Sub_Disposition'), 'Sub Disposition is required (*)').toMatch(/Sub Disposition\s*\*/);
      expect(await labelOf(modal, '#ticket-support'), 'Problem Type is required (*)').toMatch(/Problem Type\s*\*/);
      const desc = await labelOf(modal, '#Description');
      expect(desc, 'the Description field is there').toMatch(/Description/);
      expect(desc, 'Description has no *').not.toMatch(/Description\s*\*/);
      await expect(modal.locator('#Main_Disposition'), 'the cursor is in Main Disposition').toBeFocused({ timeout: 5000 });
      for (const id of ['#Main_Disposition', '#Sub_Disposition', '#ticket-support']) {
        await expect(modal.locator(`${id} option:checked`), `${id} starts with "Select"`).toHaveText(/^\s*Select\s*$/);
      }
      await expect(modal.getByText('Attachment').first(), 'the Attachment field').toBeVisible();
      await expect(modal.locator('#fileName'), 'the Attachment name box').toBeVisible();
      await expect(modal.locator('#fileName'), 'the Attachment name box is read-only').not.toBeEditable();
      await expect(modal.locator('[title="Attachment"]').first(), 'the attach button').toBeVisible();
      await expect(modal.getByRole('button', { name: 'Save', exact: true }), 'footer button Save').toBeVisible();
      await expect(modal.getByRole('button', { name: 'Close', exact: true }), 'footer button Close').toBeVisible();
      await expect(modal.getByRole('button', { name: 'Update', exact: true }), 'no Update button').toHaveCount(0);
    });

    await test.step('7. Click Close', async () => {
      await modal.getByRole('button', { name: 'Close', exact: true }).click();
      await expect(modal, 'the window closes').toHaveCount(0, { timeout: 15000 });
    });

    await test.step('8. Press F2 on the list', async () => {
      await page.locator('#supportTicket').click({ position: { x: 5, y: 5 } });   // focus on the list, not a form field
      await page.keyboard.press('F2');
      await expect(modal, 'F2 on the list opens the same "Create Ticket" window').toBeVisible({ timeout: 30000 });
      await expect(modal.locator('#Main_Disposition'), 'the same fields').toBeVisible();
      await modal.getByRole('button', { name: 'Close', exact: true }).click();
      await expect(modal).toHaveCount(0, { timeout: 15000 });
    });
    expect(guard.sent, 'nothing is saved by opening the window (no request to the support desk)').toEqual([]);
  } finally {
    await guard.off();
  }
  await os.home(app);
});
