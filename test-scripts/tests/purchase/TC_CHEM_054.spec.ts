// TC_CHEM_054: Brk/Exp Issue party list offers creditors, cash and branch ledgers only   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it set 'Brk/Exp Entry'
// although the sheet asks only 'BRK/EXP Issue', and it could pass on a missing debtor).
// Company: QA Chemist (sheet). Control Room 'BRK/EXP Issue' = Yes (put back by the fixture).
// Test data the script makes itself: a NEW Sundry Creditor (QA_Supp_CHEM_054_<time>), created from 'Select Party' of an
// unsaved purchase bill. The pure Sundry Debtors customer is QA_Party_Debtor (the sheet's QA_PARTY); the script checks it
// is in the Ledger Master first and creates it (sale bill 'Select Party' > Create, Sundry Debtors) when it is missing,
// so "not offered" can never pass on a ledger that does not exist.
// Branch division ledgers: the sheet says "if any"; the company's branch ledgers are not known, so they are not checked.
// Selectors: Brk/Exp Issue 'Select Party' (SearchBox, col-id rows) from purchase/TC_CHEM_052 (live 11-Dec); Ledger
// Master list (Alt+L, col-id LedgerName) from lib/purchaseSteps.openLedgerList.
// Destructive: no entry is saved (only the new creditor, and the debtor when missing, are created).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const DEBTOR = 'QA_Party_Debtor';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const partyRow = (name: string) => `xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(name)}])[1]`;
const ledgerRow = (name: string) => `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;

test('Brk/Exp Issue party list offers creditors, cash and branch ledgers only',
  { tag: ['@TC_CHEM_054', '@p3', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_054', createsData: true });
  const creditor = os.freshName('QA_Supp_CHEM_054');

  try {
    // Preconditions 1-3: company, setting, ledgers (a creditor of this run; the pure debtor exists)
    await app.useCompany('QA Chemist');
    await app.ensureSetting('BRK/EXP Issue = Yes');
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, creditor);
    await pur.leaveBill(app);
    await pur.openLedgerList(app, DEBTOR);
    if (!(await app.page.locator(ledgerRow(DEBTOR)).count())) {
      await app.note(`TEST DATA: ${DEBTOR} is missing in this company: creating it (Sundry Debtors)`);
      await omore.newParty(app, DEBTOR);
      await pur.openLedgerList(app, DEBTOR);
    }
    await app.assertVisible(ledgerRow(DEBTOR), { note: `${DEBTOR} exists in the Ledger Master` });
    await pur.home(app);

    await test.step('1. Open Purchase > Brk/Exp Issue and click Create (+)', async () => {
      await app.openScreen('purchase_brk_exp');
      await app.sleep(2);
      await app.assertText('Brk/Exp Issue');
    });

    await test.step("2. Press Enter on Entry Date so the 'Select Party' window opens", async () => {
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
    });

    await test.step('3. Type QA_SUPPLIER in the search and look at the list', async () => {
      // the Sundry Creditor of this run
      await app.fill(SEARCH, creditor, { insideModal: true, note: `Search ${creditor}` });
      await app.sleep(2.5);
      await app.assertVisible(partyRow(creditor), { note: 'Sundry Creditors ledger is offered' });
    });

    await test.step("4. Clear the search and type 'Cash'", async () => {
      await app.fill(SEARCH, 'Cash', { insideModal: true, note: 'Search Cash' });
      await app.sleep(2.5);
      await app.assertVisible('xpath=(//ngb-modal-window//div[@col-id][contains(translate(normalize-space(.),"cash","CASH"),"CASH")])[1]', { note: 'The Cash ledger is offered' });
    });

    await test.step('5. Clear the search and type QA_PARTY', async () => {
      await app.fill(SEARCH, DEBTOR, { insideModal: true, note: `Search ${DEBTOR}` });
      await app.sleep(2.5);
      await app.screenshot('TC_CHEM_054_debtor');
      await app.assertNotVisible(partyRow(DEBTOR), { note: 'The pure Sundry Debtors customer is NOT in the list' });
    });

    await test.step('6. Press Esc to close the window without saving', async () => {
      await pur.leaveBill(app);
      // Nothing is saved: no Brk/Exp Issue of the new creditor in the list
      await pur.purchaseMenu(app, 'Brk/Exp Issue');
      await app.sleep(2);
      expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName"][${pur.sameText(creditor)}]]`).count(),
        'no Brk/Exp Issue was saved for the party').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
