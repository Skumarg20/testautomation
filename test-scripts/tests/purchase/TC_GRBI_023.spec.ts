// TC_GRBI_023: Party list in Kirana purchase bill and F7 widening of ledger groups   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not compare the list before and after F7.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party (search box
// ngb-modal-window input#SearchBox) -> QA_Supplier_Reg -> Enter -> Start Manual Entry.
// The groups are proven by one ledger of each: QA_Party_Debtor (Sundry Debtors), QA_Supplier_Reg (Sundry Creditors),
// Cash Account (Cash). Each is searched before and after F7.
// QUESTION: expected 4 only asks to RECORD the groups listed before F7 (document: Sundry Debtors + Cash; the purchase
// list may default to Sundry Creditors - sheet UNVERIFIED). The spec logs them and asserts that F7 adds at least one of
// the three ledgers and that all three are listed after F7.
// TODO live: Space on Party Name (expected 1) reopens 'Select Party' on a purchase bill as it does on a sale bill.
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const LEDGERS = [{ name: 'QA_Party_Debtor', group: 'Sundry Debtors' }, { name: SUPPLIER, group: 'Sundry Creditors' }, { name: 'Cash Account', group: 'Cash' }];
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';

/** Which of LEDGERS the open 'Select Party' list offers (each searched, then the search cleared). */
async function listed(app: App): Promise<Record<string, boolean>> {
  const out: Record<string, boolean> = {};
  for (const l of LEDGERS) {
    await app.fill(SEARCH, l.name, { insideModal: true, note: `Search ${l.name}` });
    await app.sleep(2.5);
    out[l.name] = (await app.page.locator(`xpath=//ngb-modal-window//div[@col-id][${pur.sameText(l.name)}]`).count().catch(() => 0)) > 0;
  }
  await app.fill(SEARCH, '', { insideModal: true, note: 'clear the search' });
  await app.sleep(1.5);
  await app.note(`Select Party lists: ${LEDGERS.map((l) => `${l.name} (${l.group}) ${out[l.name] ? 'yes' : 'no'}`).join(', ')}`);
  return out;
}

test('Party list in Kirana purchase bill and F7 widening of ledger groups',
  { tag: ['@TC_GRBI_023', '@p3', '@purchase', '@grocery', '@party'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_023', createsData: false });
  let before: Record<string, boolean> = {};
  await app.useCompany(CO);

  try {
    await test.step("1. Press Alt+P: the 'Select Party' window opens (or press Space on Party Name)", async () => {
      await os.home(app);
      await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
    });

    await test.step('2. Read which ledgers are listed (note their groups)', async () => {
      before = await listed(app);
      await app.screenshot('TC_GRBI_023_before_F7');
    });

    await test.step('3. Press F7', async () => {
      await app.press('F7', { target: SEARCH, note: 'F7: widen the ledger groups' });
      await app.sleep(2.5);
    });

    await test.step('4. Read the list again', async () => {
      const after = await listed(app);
      if (app.failed) return;
      for (const l of LEDGERS) expect.soft(after[l.name], `after F7 ${l.group} (${l.name}) is listed`).toBe(true);
      expect(test.info().errors, 'F7 lists Sundry Debtors, Sundry Creditors and Cash ledgers').toHaveLength(0);
      expect(LEDGERS.some((l) => !before[l.name] && after[l.name]), 'F7 widens the list (a ledger missing before F7 is listed after it)').toBe(true);
    });

    await test.step("5. Pick QA_Supplier_Reg and press Enter; click 'Start Manual Entry' if asked", async () => {
      await pur.pickParty(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
    });

    await test.step('6. Check where the cursor goes', async () => {
      const at = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');
      await app.note(`Cursor after the party: #${at}`);
      if (!app.failed) expect(at, 'Enter moves on (to Invoice No. / Product)').toMatch(/entryNo|itemLinkID/i);
      // expected 1: Space on Party Name opens the party list
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
      await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space on Party Name' });
      await app.sleep(2);
      await app.assertVisible('ngb-modal-window:visible:has-text("Select Party")', { note: 'Space opens the party list' });
      await app.press('Escape', { note: 'close the party list' });
      await app.sleep(1.5);
    });

    await test.step('7. Close with Esc + Yes', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
