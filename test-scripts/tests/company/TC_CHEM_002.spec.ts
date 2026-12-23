// TC_CHEM_002: Chemist and Pharma: Expiry Date Required in Purchase defaults to Yes; Billing [General] defaults to No   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens from sales/TC_CHEM_017 (passed live 20-Nov-2026, QA Pharma Distribution): Alt+N 'Party Name', Enter on Date >
// 'Select Party'; the bill's gear #aControlRoomSetting > Advance Setting tab (the last tab) > 'Expiry & MFG' card Configure >
// 'Expiry Date Required?' select #isExpiaryDate; grid header 'Exp. Date'; typing QA_BATCH_ITEM in the Product cell, its
// row in 'Select Item', the batch window 'Closing Qty.'. A company whose bill opens without the party list (Ask Party =
// Don't Ask) gets it with Space on the party box (company/TC_COTH_197, QA Billing General).
// Party: QA_Party_Debtor (the sheet's QA party of each QA company; picked, never changed). Item: QA_BATCH_ITEM is made /
// stocked by lib/testData.ensureBatchItem when it is missing in QA Pharma Distribution.
// Companies: QA Chemist (type 5), QA Pharma Distribution (type 13), QA Billing General (type 3), opened without the baseline
// put-back (read only; the sheet notes the expiry settings must be as created).
// Test data: possibly QA_BATCH_ITEM + one purchase of it (ensureBatchItem, only when missing). No bill is saved; the
// settings window is closed with Esc, never saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PARTY = 'QA_Party_Debtor';
const ITEM = 'QA_BATCH_ITEM';
const EXPIRY = '#isExpiaryDate >> visible=true';
const EXP_HEADER = 'xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Exp. Date"][not(ancestor::ngb-modal-window)]';
const BATCH_EXP_HEADER = 'xpath=//ngb-modal-window//div[contains(@class,"ag-header-cell")][starts-with(normalize-space(),"Exp")]';

/** Step 2: Alt+N, Enter on Date, QA_Party_Debtor in 'Select Party'. */
async function newBillWithParty(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+N', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', note: 'Enter on Date' });
  await app.sleep(1.5);
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', unlessText: 'Select Party', note: 'Open Select Party (company without the party list on Enter)' });
  await app.waitText('Select Party');
  await os.pickParty(app, PARTY);
}

/** Steps 3-5: bill gear > Advance Setting > Expiry & MFG Configure; 'Expiry Date Required?'; Esc twice; leave the bill. */
async function readExpiryRequired(app: App, shot: string): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Bill Settings (gear icon)' });
  await app.sleep(2.5);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: 'Advance Setting tab' });
  await app.sleep(2);
  await app.click('xpath=//*[starts-with(normalize-space(text()),"Expiry & MFG")]/ancestor::*[.//button[normalize-space()="Configure"]][1]//button[normalize-space()="Configure"]', { note: "'Expiry & MFG' card: Configure" });
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
  const v = await app.page.locator(EXPIRY).first().evaluate((e) => {
    const s = e as HTMLSelectElement;
    return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : '';
  });
  await app.note(`Expiry Date Required? = ${v}`);
  await app.screenshot(shot);
  await app.press('Escape', { note: 'Esc (close without saving)' });
  await app.sleep(1);
  await app.press('Escape', { note: 'Esc (close the settings panel)' });
  await app.sleep(1.5);
  await os.home(app);   // leave the bill without saving (Esc, Yes)
  return v;
}

test('Chemist and Pharma: Expiry Date Required in Purchase defaults to Yes; Billing [General] defaults to No',
  { tag: ['@TC_CHEM_002', '@p2', '@company', '@settings', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_002', createsData: true });

  await test.step('1. Open QA Chemist', async () => {
    await app.useCompany('QA Chemist', { noBaseline: true });
  });

  await test.step("2. Press Alt+N (new Sale Bill); press Enter on Date and pick party QA_Party_Debtor in 'Select Party'", async () => {
    await newBillWithParty(app);
  });

  await test.step("3-5. Bill Settings gear > 'Advance Setting' > Configure on 'Expiry & MFG'; read 'Expiry Date Required?' and press Esc twice; leave the bill without saving", async () => {
    expect(await readExpiryRequired(app, 'TC_CHEM_002_chemist'), "QA Chemist: 'Expiry Date Required?' = Yes").toBe('Yes');
  });

  await test.step('6. Repeat steps 2-5 in QA Pharma Distribution and in QA Billing General', async () => {
    await app.useCompany('QA Pharma Distribution', { noBaseline: true });
    await newBillWithParty(app);
    expect(await readExpiryRequired(app, 'TC_CHEM_002_pharma'), "QA Pharma Distribution: 'Expiry Date Required?' = Yes").toBe('Yes');
    await app.useCompany('QA Billing General', { noBaseline: true });
    await newBillWithParty(app);
    expect(await readExpiryRequired(app, 'TC_CHEM_002_billing'), "QA Billing General: 'Expiry Date Required?' = No").toBe('No');
  });

  await test.step('7. In QA Pharma Distribution, on a new sale bill type QA_BATCH_ITEM in the Product cell and look at the grid and batch window columns', async () => {
    await app.useCompany('QA Pharma Distribution', { noBaseline: true });
    await td.ensureBatchItem(app);
    await newBillWithParty(app);
    await app.assertVisible(EXP_HEADER, { note: "With Yes the 'Exp. Date' column is shown in the sale grid" });
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
    for (const ch of ITEM) await app.press(ch, { note: `type ${ch}` });   // key by key, as TC_CHEM_017 (live)
    await app.sleep(3);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true, note: `${ITEM} row` });
    await app.waitText('Closing Qty.', { note: 'the batch window opens' });
    await app.sleep(1.5);
    await app.screenshot('TC_CHEM_002_batch_window');
    await app.assertVisible(BATCH_EXP_HEADER, { note: 'With Yes the expiry column is shown in the batch window' });
    await os.home(app);   // nothing is saved
  });
});
