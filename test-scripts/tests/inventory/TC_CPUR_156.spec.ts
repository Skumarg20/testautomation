// TC_CPUR_156: Sale Type field in Stock Issue via Advance Setting opens Sale Master on Spacebar   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Sale types: the defaults (sheet).
// The setting is the Stock Issue screen's own (Settings > Stock Issue Setting > Advance Setting > 'Ask Sale Type at the
// time of Billing?'), changed with app.formSetting (it opens Advance Setting when the row is not on the first page). Its value
// before the test is read first (lib/crUi readFormSetting) and set back in the finally block.
// QUESTION: the sheet says "set the setting back to No"; backend/config/control_room.json shows Yes for the 'Ask Sale Type'
// rows of the QA baseline. The value read before the test is put back (No when it was No).
// Screens: Sale > Stock Issue (+) as sales/TC_SALE_058 (passed). The Sale Type box is found by its label text "Sale Type"
// (the first input after it) and the window by its title 'Sale Master': TODO live.
// Destructive: no entry is saved; the screen setting is put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/crUi';

const COMPANY = 'QA Billing General';
const LABEL = 'Ask Sale Type at the time of Billing?';
const SALE_TYPE = 'xpath=(//*[normalize-space(text())="Sale Type"]/following::input[1])[1]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test("Sale Type field in Stock Issue via Advance Setting → 'Ask Sale Type at the time of Billing?' = Yes → new Stock Issue shows Sale Type → Spacebar opens 'Sale Master' → the picked sale type fills the field",
  { tag: ['@TC_CPUR_156', '@p3', '@inventory', '@stock-issue', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_156', createsData: false });
  let orig = '';
  let picked = '';

  try {
    await test.step('1. Open Sale > Stock Issue and click (+)', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Issue = Yes');
      await newIssue(app);
    });

    await test.step('2. Click Settings > Stock Issue Setting > Advance Setting', async () => {
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (when asked)' });
      orig = app.failed ? '' : await cr.readFormSetting(app.page, LABEL).catch(() => '');
      await app.note(`${LABEL} (Stock Issue) is ${orig || '(not read)'}`);
      halt(app);
      expect(['Yes', 'No'], `Advance Setting has '${LABEL}'`).toContain(orig);
    });

    await test.step("3. Set 'Ask Sale Type at the time of Billing?' = Yes and save", async () => {
      await app.formSetting(`${LABEL} = Yes`);
    });

    await test.step('4. Close and open a new Stock Issue', async () => {
      await newIssue(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (when asked)' });
      await app.sleep(1);
    });

    await test.step('5. Move to the Sale Type field', async () => {
      await app.screenshot('TC_CPUR_156_header');
      halt(app);
      expect(await app.page.locator(SALE_TYPE).first().isVisible().catch(() => false), "A 'Sale Type' field is shown in the Stock Issue header").toBe(true);
      await app.click(SALE_TYPE, { note: 'Sale Type' });
    });

    await test.step('6. Press Spacebar in it', async () => {
      await app.press('Space', { target: SALE_TYPE, note: 'Spacebar' });
      await app.waitText('Sale Master', { note: "Spacebar opens the 'Sale Master' window" });
      halt(app);
      expect(await os.seen(app, 'Sale Master'), "Spacebar opens the 'Sale Master' window").toBe(true);
    });

    await test.step('7. Pick a sale type and press Enter', async () => {
      const first = 'xpath=(//ngb-modal-window//div[@role="row"][@row-index="0"]//div[@role="gridcell"])[1]';
      picked = app.failed ? '' : (await app.page.locator(first).first().innerText().catch(() => '')).trim();
      await app.note(`sale type picked: ${picked}`);
      await app.click(first, { insideModal: true, note: `Sale type ${picked}` });
      await app.press('Enter');
      await app.sleep(2);
      const v = app.failed ? '' : (await app.page.locator(SALE_TYPE).first().inputValue().catch(() => '')).trim();
      await app.screenshot('TC_CPUR_156_picked');
      halt(app);
      expect(picked, 'a sale type is listed in Sale Master').toBeTruthy();
      expect(v, 'The picked sale type fills the field').toBe(picked);
    });

    await test.step('8. Press Esc and discard; set the setting back to No', async () => {
      await os.home(app);
      halt(app);
      await newIssue(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party' });
      await app.formSetting(`${LABEL} = ${orig}`, { note: `put back to ${orig} (see the QUESTION in the header)` });
      orig = '';
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (orig) {
        await newIssue(app);
        await app.press('Escape', { optional: true, ifText: 'Select Party' });
        await app.formSetting(`${LABEL} = ${orig}`, { note: `put ${LABEL} back to ${orig}` });
      }
      await os.home(app);
    });
  }
});

async function newIssue(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_stock_issue', { note: 'Sale > Stock Issue (+)' });
  await app.sleep(2);
}
