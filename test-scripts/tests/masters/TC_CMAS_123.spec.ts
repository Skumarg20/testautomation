// TC_CMAS_123: Transport Required = Yes shows Master > Other Master > Transport   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Setting: 'Transport Required #1' - the Control Room has two rows that read 'Transport Required' ('Transport Required' and
// 'Transport Required?'); the first is the one that shows the menu (masters/TC_CMAS_124, passed 19-Nov-2026). No in the QA
// baseline; set Yes then No by the steps, and the fixture puts it back.
// Menu: side-menu search 'Transport' > 'Master / Other Master / Transport' > 'Transport List' > F2 'Create Transport'
// (masters/TC_CMAS_124, 126, passed). With No, the same search must not offer the entry; with Yes the same search shows it,
// so the hidden check is not one that cannot fail.
// Test data: none (the Create window is closed without saving). Changes Control Room (put back).
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ENTRY = 'xpath=//p[normalize-space()="Master / Other Master / Transport"]';

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search typed, results listed (masters/TC_CMAS_124, passed). */
async function menuSearch(app: App, text: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', text, { insideModal: true });
  await app.sleep(3);
}

test("Transport Required = Yes shows Master > Other Master > Transport → Control Room Transport Required = Yes → the Transport entry opens the Transport List with Create → No → the entry is hidden",
  { tag: ['@TC_CMAS_123', '@p2', '@masters', '@transport', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_123', createsData: false });

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step("2-5. Click the Settings icon > Control Room > Configure; search 'Transport'; set 'Transport Required' = Yes; press Esc, click Save, click Ok", async () => {
      await app.setSetting('Transport Required #1 = Yes');
      await app.assertSetting('Transport Required #1 = Yes');
    });

    await test.step("6. Open Master > Other Master and look for 'Transport'", async () => {
      await menuSearch(app, 'Transport');
      await app.assertVisible(ENTRY, { note: 'Yes: Master > Other Master > Transport is shown' });
      await app.click(ENTRY, { insideModal: true, note: 'Open it' });
      await app.waitText('Transport List', { note: 'it opens the transporter list' });
      await app.sleep(2);
      await app.press('F2', { note: 'Create' });
      await app.waitText('Create Transport', { note: '... with Create' });
      await app.assertVisible('#txtTransportName');
      await app.press('Escape', { note: 'Close without saving' });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });

    await test.step("7. Set 'Transport Required' = No the same way and look again", async () => {
      await home(app);
      await app.setSetting('Transport Required #1 = No');
      await app.assertSetting('Transport Required #1 = No');
      await app.reload();
      await app.sleep(3);
      await menuSearch(app, 'Transport');
      await app.assertNotVisible(ENTRY, { note: 'No: the Transport entry is hidden' });
      await app.press('Escape', { note: 'Close the menu search' });
      await app.sleep(1);
    });
  } finally {
    await app.cleanup(async () => {
      await home(app);
    });
  }
});
