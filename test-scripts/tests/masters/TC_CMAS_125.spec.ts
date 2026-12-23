// TC_CMAS_125: Duplicate transporter name is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Setting: 'Transport Required #1' = Yes (No in the QA baseline; the fixture puts it back) - masters/TC_CMAS_124.
// Test data the script makes itself: the precondition transporter (sheet: QA_Trans_1) is a NEW one QA_Trans_125_<time>,
// saved first with the fields of masters/TC_CMAS_124 (passed 19-Nov-2026: name, More Options, address, State, test mobile);
// the case then tries to save the same name again. Deleted at the end.
// Selectors: side-menu search > 'Master / Other Master / Transport' > 'Transport List', F2 'Create Transport',
// #txtTransportName, #ddlMore, #txtAddress1, #ddlstate, #MobileNo, Save button, 'Record Saved Successfully', row Delete
// (masters/TC_CMAS_124, 126).
// QUESTION: the duplicate message text is not known (KB: duplicate key transportname, Transport.cs:145); the spec accepts a
// message with 'already' / 'exist' / 'duplicate'.
// Destructive: creates one transporter, deleted again.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Master > Other Master > Transport (masters/TC_CMAS_124, passed). */
async function transportList(app: App, search?: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Transport', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Other Master / Transport"]', { insideModal: true });
  await app.waitText('Transport List');
  await app.sleep(2);
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

/** Create Transport: name, More Options, address, State, test mobile (masters/TC_CMAS_124); not saved yet. */
async function fillTransport(app: App, name: string): Promise<void> {
  await app.press('F2', { note: 'Create' });
  await app.waitText('Create Transport');
  await app.sleep(1);
  await app.fill('#txtTransportName', name, { insideModal: true, note: `Name ${name}` });
  await app.click('#ddlMore', { insideModal: true, note: 'More Options' });
  await app.sleep(1);
  await app.fill('#txtAddress1', 'QA test address', { insideModal: true });
  await app.click('#ddlstate', { insideModal: true });
  for (const k of 'Uttar') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.assertValue('#ddlstate', 'Uttar Pradesh');
  await app.fill('#MobileNo', '{{mobile}}', { insideModal: true, note: 'test mobile' });
}

async function save(app: App): Promise<void> {
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true, note: 'F10 Save' });
}

/** List rows (outside windows) whose cell shows exactly `name`, counted once per row. */
async function rowCount(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => new Set([...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n))
    .map((r) => r.getAttribute('row-index'))).size, name).catch(() => -1);
}

test('Duplicate transporter name is refused → transporter QA_Trans_125 saved → Create again with the same name → F10 → refused with a duplicate-name message → only one in the list',
  { tag: ['@TC_CMAS_125', '@p2', '@masters', '@transport'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_125', createsData: true });
  const name = os.freshName('QA_Trans_125');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Transport Required #1 = Yes');
      // precondition data: the transporter that already exists
      await transportList(app);
      await fillTransport(app, name);
      await save(app);
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await app.assertVisible(`xpath=${rowX(name)}`, { note: `${name} exists` });
    });

    await test.step('2-3. Open Master > Other Master > Transport, click Create; Name: QA_Trans_1', async () => {
      await transportList(app);
      await fillTransport(app, name);
    });

    await test.step('4. Press F10 (or click Save)', async () => {
      const t0 = await pageNow(app.page);
      await save(app);
      await app.sleep(4);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`Second ${name}: the app said: ${said || '(nothing)'}`);
      if (!app.failed) {
        expect(said, 'save refused').not.toMatch(/saved successfully/i);
        expect(said, 'with a duplicate-name message').toMatch(/already|exist|duplicate/i);
      }
    });

    await test.step('5. Read the message and search QA_Trans_1', async () => {
      if (await app.page.locator('ngb-modal-window:visible').count()) {
        await app.press('Escape', { note: 'Close the Create window' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(1.5);
      }
      await transportList(app, name);
      const n = await rowCount(app, name);
      if (!app.failed) expect(n, `only one ${name} in the list`).toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      if (await app.page.locator('ngb-modal-window:visible').count()) {
        await app.press('Escape');
        await app.click('#btnYes', { optional: true, insideModal: true });
      }
      await transportList(app, name);
      for (let i = 0; i < 2; i++) {
        await app.click(`xpath=${rowX(name)}`, { optional: true });
        await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${name}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2.5);
      }
      await home(app);
    });
  }
});
