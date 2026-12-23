// TC_CPUR_155: 'Ask Party in Retail Billing' in Stock Issue - Don't Ask / Ask / Ask on Spacebar   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Customer QA_Party_Debtor: created from the Select Party window
// (lib/outstandingSteps createParty) when the company does not have it.
// The setting is the Stock Issue screen's own (Settings > 'Stock Issue Setting'), changed with app.formSetting (the screen's
// gear, as the Python form_setting). Its value before the test is read first (lib/crUi readFormSetting) and set back in the
// finally block - form settings are not put back by the fixture.
// Screens: Sale > Stock Issue (+) = openScreen('sale_stock_issue') as sales/TC_SALE_058 (passed, QA Billing General); party
// field [formcontrolname="ledgerName"] as inventory/TC_CPUR_154 (passed). "Cursor goes straight to the items" = the focused
// box is a grid cell of line 1 (#txt-...-0), not the party: TODO live.
// Destructive: no entry is saved (each is discarded with Esc); the screen setting is put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/crUi';

const COMPANY = 'QA Billing General';
const PARTY = 'QA_Party_Debtor';
const LABEL = 'Ask Party in Retail Billing';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test("'Ask Party in Retail Billing' in Stock Issue → Don't Ask: no party, cursor in the items → Ask: Select Party before the items → Ask on Spacebar: party list only after Spacebar, QA_Party_Debtor filled in",
  { tag: ['@TC_CPUR_155', '@p3', '@inventory', '@stock-issue', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_155', createsData: true });
  let orig = '';

  try {
    await test.step('1. Open Sale > Stock Issue and click (+)', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Issue = Yes');
      await newIssue(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (when asked)' });
    });

    await test.step("2. Click Settings > 'Stock Issue Setting'", async () => {
      orig = app.failed ? '' : await cr.readFormSetting(app.page, LABEL).catch(() => '');
      await app.note(`${LABEL} (Stock Issue) is ${orig || '(not read)'}`);
      halt(app);
      expect(["Don't Ask", 'Ask', 'Ask on Spacebar'], `the Stock Issue Setting has '${LABEL}'`).toContain(orig);
    });

    await test.step("3. Set 'Ask Party in Retail Billing' = Don't Ask, save the setting, close and open a new Stock Issue; look for a party field", async () => {
      await app.formSetting(`${LABEL} = Don't Ask`);
      await newIssue(app);
      await app.sleep(3);
      const asked = await os.seen(app, 'Select Party');
      const focus = await focusedId(app);
      await app.note(`Don't Ask: Select Party shown ${asked}; focus #${focus}`);
      await app.screenshot('TC_CPUR_155_dont_ask');
      halt(app);
      expect(asked, "Don't Ask: no party is asked (no Select Party window)").toBe(false);
      expect(focus, "Don't Ask: the cursor goes straight to the items (a line-1 grid box)").toMatch(/-0$/);
    });

    await test.step('4. Set it to Ask, save, open a new Stock Issue; note whether the party is asked before the items', async () => {
      await app.formSetting(`${LABEL} = Ask`);
      await newIssue(app);
      await app.waitText('Select Party', { note: 'Ask: the party is asked first' });
      const focus = await focusedId(app);
      await app.screenshot('TC_CPUR_155_ask');
      halt(app);
      expect(await os.seen(app, 'Select Party'), 'Ask: the party is asked (Select Party window)').toBe(true);
      expect(focus, 'Ask: asked before the items (the cursor is not in the item grid)').not.toMatch(/^txt-.*-0$/);
      await app.press('Escape', { note: 'Close the party list' });
      await app.sleep(1);
    });

    await test.step('5. Set it to Ask on Spacebar, save, open a new Stock Issue; in the party field press Spacebar', async () => {
      await app.formSetting(`${LABEL} = Ask on Spacebar`);
      await newIssue(app);
      await app.sleep(3);
      const before = await os.seen(app, 'Select Party');
      await app.note(`Ask on Spacebar: Select Party shown before Spacebar: ${before}`);
      halt(app);
      expect(before, 'Ask on Spacebar: no party list before Spacebar').toBe(false);
      await app.click(PARTY_BOX, { note: 'Party field' });
      await app.press('Space', { target: PARTY_BOX, note: 'Spacebar' });
      await app.waitText('Select Party', { note: 'the party list opens after Spacebar' });
    });

    await test.step('6. Pick QA_Party_Debtor from the list that opens', async () => {
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', PARTY, { insideModal: true, note: `Search ${PARTY}` });
      await app.sleep(2.5);
      const there = await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count().catch(() => 0);
      if (!there) {
        await app.note(`TEST DATA: ${PARTY} is missing in this company: creating it`);
        await os.createParty(app, PARTY);
      } else await os.pickParty(app, PARTY);
      await app.screenshot('TC_CPUR_155_spacebar');
      halt(app);
      expect(await app.page.locator(PARTY_BOX).first().inputValue(), 'Ask on Spacebar: QA_Party_Debtor is filled in').toBe(PARTY);
    });

    await test.step('7. Press Esc and discard each entry', async () => {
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

/** Dashboard, then Sale > Stock Issue (+): a new Stock Issue. */
async function newIssue(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_stock_issue', { note: 'Sale > Stock Issue (+)' });
  await app.sleep(2);
}

async function focusedId(app: App): Promise<string> {
  return app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');
}
