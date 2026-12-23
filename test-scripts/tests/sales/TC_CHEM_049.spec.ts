// TC_CHEM_049: BRK/EXP Receive menu appears only when Control Room BRK/EXP Receive = Yes (Chemist default No)   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data: none is made (a Control Room switch and the side menu only).
// Expected (sheet): No -> the Sale menu has no Brk/Exp Receive; Yes -> Sale > Brk/Exp Receive is listed and opens;
// a fresh Chemist company starts with No, a Pharma company with Yes.
// Data note: the 'fresh company' part is checked on the QA companies as the test opens them (each test starts from the
// company's QA baseline: QA Chemist BRK/EXP Receive = No, QA Pharma Distribution = Yes) - see QUESTION.
// Setting: 'BRK/EXP Receive' (select#ddl511) is set No, then Yes, then back to the value read at the start (step 9) BEFORE
// the test switches to QA Pharma Distribution, so nothing is left to put back in the wrong company.
// Side menu selectors as lib/outstandingSteps saleReturnList (live 14-Dec-2026). Menu caption: see QUESTION.
// Destructive: changes a Control Room setting of QA Chemist and puts it back; no data.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CHEMIST = 'QA Chemist';
const PHARMA = 'QA Pharma Distribution';
const SETTING = 'BRK/EXP Receive';
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOW = 'abcdefghijklmnopqrstuvwxyz';
// QUESTION: the sheet marks the exact menu caption UNVERIFIED; the entry is matched as 'Brk/Exp Receive' (title or text,
// any letter case) and never the separate 'Brk/Exp Receive Challan' entry.
const ENTRY = `xpath=//a[starts-with(@id,"menu-") and not(contains(@class,"addLInks")) and (translate(normalize-space(@title),"${LOW}","${UP}")="BRK/EXP RECEIVE" or translate(normalize-space(.),"${LOW}","${UP}")="BRK/EXP RECEIVE")]`;
const SALE_RETURN = 'xpath=//a[@title="Return" and starts-with(@id,"menu-") and not(contains(@class,"addLInks"))]';

test('BRK/EXP Receive menu appears only when Control Room BRK/EXP Receive = Yes (Chemist default No)',
  { tag: ['@TC_CHEM_049', '@p2', '@sales', '@settings', '@brk-exp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_049', createsData: true });

  await test.step('Precondition: Companies QA Chemist and QA Pharma Distribution; back up the Control Room value', async () => {
    await app.useCompany(CHEMIST);
    // QUESTION: 'A fresh Chemist company starts with No' is read on QA Chemist's baseline value, not on a new company
    await app.assertSetting(`${SETTING} = No`, { note: 'QA Chemist starts with BRK/EXP Receive = No' });
  });

  await test.step("1-5. Open the dashboard (Alt+H) and click the Settings (gear) icon; Control Room > Configure; search 'BRK'; set 'BRK/EXP Receive' = No; Esc and Yes to 'Save Changes'", async () => {
    await os.home(app);
    await app.setSetting(`${SETTING} = No`);
    await app.assertSetting(`${SETTING} = No`);
  });

  await test.step('6. Open the Sale menu and look for Brk/Exp Receive', async () => {
    await openSaleMenu(app);
    await app.screenshot('TC_CHEM_049_no');
    await app.assertNotVisible(ENTRY, { note: 'No: the Sale menu has no Brk/Exp Receive' });
  });

  await test.step("7. Set 'BRK/EXP Receive' = Yes (Esc > Save Changes Yes)", async () => {
    await os.home(app);
    await app.setSetting(`${SETTING} = Yes`);
    await app.assertSetting(`${SETTING} = Yes`);
  });

  await test.step('8. Open the Sale menu again and click Brk/Exp Receive', async () => {
    await openSaleMenu(app);
    await app.assertVisible(ENTRY, { note: 'Yes: Sale > Brk/Exp Receive is listed' });
    await app.click(ENTRY, { note: 'Sale > Brk/Exp Receive' });
    await app.sleep(3);
    await app.screenshot('TC_CHEM_049_yes');
    // the screen of brkexp.receive.factory.ts: page heading 'Brk/Exp Receive', route /sale/brkexpreceive
    await expect(app.page, 'Yes: Sale > Brk/Exp Receive opens').toHaveURL(/brkexp/i, { timeout: 20000 });
    await app.assertText('Brk/Exp Receive');
  });

  await test.step('9. Restore the original value', async () => {
    await os.home(app);
    await app.setSetting(`${SETTING} = No`);
    await app.assertSetting(`${SETTING} = No`);
  });

  await test.step('Expected 3: a Pharma company starts with Yes', async () => {
    await app.useCompany(PHARMA);
    // QUESTION: read on QA Pharma Distribution's baseline value, not on a new company (see the Chemist check above)
    await app.assertSetting(`${SETTING} = Yes`, { note: 'QA Pharma Distribution starts with BRK/EXP Receive = Yes' });
    await os.home(app);
  });
});

/** Dashboard -> side menu: fold Purchase, open Sale (as lib/outstandingSteps saleReturnList); Sale > Return shows. */
async function openSaleMenu(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]', { note: 'Side menu: fold (Purchase)' });
  await app.sleep(1);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]', { note: 'Side menu: Sale' });
  await app.sleep(1.5);
  await app.assertVisible(SALE_RETURN, { note: 'The Sale menu is open (Sale > Return shows)' });
}
