// TC_CHEM_203: ABHA button on the sale bill appears only for business type 5 with the ABHA Control Room value set   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet. The button id is btnAbha<tabId> (processout.transaction.component.html:1188-1191).
// Precondition check: the ABHA text field 'Abha Id for pharmacy store' (field 4426) is READ in QA Chemist's Control
// Room; the case needs it filled.
// NOT AUTOMATED - step 5 (clear the ABHA value, look again, restore it): the field is a free-text box and lib/controlRoom
// sets only drop-downs and check boxes, so the script cannot clear and restore it safely. The step is written down in
// the test as an annotation ('not automated'), never as a pass. QUESTION: automate step 5 once a text-setting writer exists.
// Not destructive: nothing is saved or changed.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const ABHA = 'xpath=//*[starts-with(@id,"btnAbha")]';

async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party (only the buttons are read)' });
  await app.sleep(3);
}

test('ABHA button on the sale bill only for business type 5 with the ABHA value set → QA Chemist (ABHA value filled): new Sale Bill → Abha button visible → QA Pharma Distribution (type 13): new Sale Bill → no Abha button',
  { tag: ['@TC_CHEM_203', '@p2', '@sales', '@abha'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_203', createsData: false });

  try {
    await test.step('1. Select company QA Chemist', async () => {
      await app.useCompany('QA Chemist');
      let value = '';
      try {
        value = (await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value;
      } catch (e) {
        await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
      }
      await app.note(`QA Chemist Control Room 'Abha Id for pharmacy store' = "${value}"`);
      expect(value.trim(), "precondition: QA Chemist's ABHA field 'Abha Id for pharmacy store' (4426) is filled").not.toBe('');
    });

    await test.step('2. Open Sale > Bill and press F2 (or click Create): a new Sale Bill tab opens with Party Name = Cash Account', async () => {
      await newBill(app);
    });

    await test.step("3. Look at the bill buttons for 'Abha'", async () => {
      await app.assertVisible(ABHA, { note: "QA Chemist with the value set: 'Abha' button visible (id btnAbha<tabId>)" });
      await app.screenshot('TC_CHEM_203_chemist');
    });

    await test.step('4. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
      await id.leaveSaleBill(app);
    });

    await test.step('5. Clear the ABHA Control Room value in QA Chemist (if allowed), reopen Sale > Bill and look again; restore the value', async () => {
      // NOT AUTOMATED (see the header): the expected 'QA Chemist with the value empty: no Abha button' is not checked here
      test.info().annotations.push({ type: 'not automated', description: 'TC_CHEM_203 step 5: clearing / restoring the ABHA text setting is not possible with lib/controlRoom' });
      await app.note('Step 5 NOT AUTOMATED: the ABHA field is a text box the Control Room helper cannot clear and restore');
    });

    await test.step('6. Switch to QA Pharma Distribution, open Sale > Bill, look for \'Abha\'', async () => {
      await app.useCompany('QA Pharma Distribution');
      await newBill(app);
      await app.assertNotVisible(ABHA, { note: 'QA Pharma Distribution (type 13): no Abha button' });
      await app.screenshot('TC_CHEM_203_pharma');
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('7. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
