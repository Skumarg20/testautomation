// TC_CMAS_120: Scrap store is hidden in the bill store picker except for Breakage/Expiry receive   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens reused from live-verified siblings: TC_CMAS_119 (19-Nov-2026: the bill's store box input[id^="txtStore"],
// typing in it opens 'Select Store', rows = gridcells), TC_CHEM_049 (Sale > Brk/Exp Receive menu entry
// a[@title="Brk/Exp Receive"] under menu-2, shown when Control Room 'BRK/EXP Receive' = Yes).
// Test data: none made; nothing is saved. Party QA_Party_Debtor (sheet's party), company QA Chemist.
// Settings for the test (put back by the fixture): 'Multi Store' = Yes, 'BRK/EXP Receive' = Yes.
// QUESTION: the name of the scrap store in QA Chemist is not known (the sheet: 'a scrap store exists'); the script
// takes the store(s) offered in Brk/Exp Receive but not in the Sale Bill as the scrap store, and needs at least one.
// QUESTION: that the Brk/Exp Receive form has the same store box (input[id^="txtStore"]) is UNVERIFIED (sheet refs).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const PARTY = 'QA_Party_Debtor';
const STORE = 'input[id^="txtStore"]';

/** Open the store picker of the open document and read every store listed; the picker is closed again (Esc). */
async function storesInPicker(app: App): Promise<string[]> {
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true, note: 'Close an item list that opened by itself' });
  await app.click(STORE, { note: 'Store box' });
  await app.press('q', { note: 'Typing opens the store picker' });
  await app.waitText('Select Store');
  await app.sleep(1.5);
  // the typed letter filters the list: clear the search, if the picker has one
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', '', { insideModal: true, optional: true, note: 'Clear the search' });
  await app.sleep(1.5);
  const names = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop();
    if (!m) return [];
    return [...new Set([...m.querySelectorAll('[role=row][row-index] [role=gridcell]')]
      .map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean))];
  });
  await app.note(`Stores listed: ${names.join(', ')}`);
  await app.press('Escape', { note: 'Close the store picker' });
  await app.sleep(1);
  return names;
}

test('Scrap store is hidden in the bill store picker except for Breakage/Expiry receive',
  { tag: ['@TC_CMAS_120', '@p3', '@sales', '@store'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_120', createsData: false });
  let saleStores: string[] = [];
  let brkStores: string[] = [];

  await test.step('1. Log in and open QA Chemist', async () => {
    await app.useCompany('QA Chemist');
    await app.setSetting('Multi Store = Yes');
    await app.setSetting('BRK/EXP Receive = Yes');
  });

  await test.step('2. Open Sale > Bill, pick party QA_Party_Debtor', async () => {
    await os.newSaleBill(app);
    await os.pickParty(app, PARTY);
  });

  await test.step('3. Open the Store picker on the bill and read all stores', async () => {
    saleStores = await storesInPicker(app);
    expect(saleStores.length, 'the sale bill picker lists stores').toBeGreaterThan(0);
    await app.screenshot('TC_CMAS_120_sale');
  });

  await test.step('4. Press Esc and close the bill without saving', async () => {
    await os.home(app);
  });

  await test.step('5. Open the Breakage / Expiry receive bill', async () => {
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: Sale' });
    await app.sleep(2);
    await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]/following-sibling::a[contains(@class,"addLInks")]', { optional: true, note: 'Sale > Brk/Exp Receive (+)' });
    if (!(await os.seen(app, 'Select Party'))) {
      await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]', { note: 'Sale > Brk/Exp Receive' });
      await app.sleep(3);
      await app.press('F2', { optional: true, unlessText: 'Select Party', note: 'Create/F2' });
    }
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.pickParty(app, PARTY);
    // Bill details: Returns of Bills = Manual > OK (TC_CHEM_024's flow) - closed when it opens
    await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, optional: true, note: 'Close Bill Details (manual)' });
    await app.sleep(2);
  });

  await test.step('6. Open the Store picker and read all stores', async () => {
    brkStores = await storesInPicker(app);
    await app.screenshot('TC_CMAS_120_brkexp');
  });

  await test.step('7. Close without saving', async () => {
    await os.home(app);
  });

  await test.step('Sale bill picker: the scrap store is not listed; Brk/Exp receive picker: the scrap store is listed', async () => {
    const scrap = brkStores.filter((s) => !saleStores.includes(s));
    await app.note(`Store(s) only in Brk/Exp Receive (scrap): ${scrap.join(', ') || '(none)'}`);
    expect(scrap.length, 'Brk/Exp receive picker lists the scrap store, which the sale bill picker does not').toBeGreaterThan(0);
    await app.assertNoText('Saved Successfully', { note: 'Nothing is saved' });
  });
});
