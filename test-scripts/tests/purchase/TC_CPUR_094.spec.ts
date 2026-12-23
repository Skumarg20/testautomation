// TC_CPUR_094: Un-mapped party in a multi-bill import can be created from the Party Mapping window   (P3)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Written 18-Dec-2026 from the live probes of the Import screens (lib/importSteps.ts header).
// Company: QA GST Billing General (os.COMPANY).
// 'Import Multiple Purchase Bills from Excel' (live 18-Dec-2026) = Utilities > Transaction Import (/transactionimport:
// Method Name, Import To, Party / Item Show Un-Match, File Path, F11 Import) with a method made for Import For = Multiple
// (importmethod.component.ts: a multi method needs Bill Number, Bill Date, Party Name, Item Name and Item Qty mapped).
// Test data the script makes itself:
//   - a multi-bill Excel (Bill No, Bill Date, Party Name, Item Name, Qty, Rate) whose party QA_Sup094_<time> is not in the
//     books, by lib/xlsxFile.ts;
//   - the multi-bill import method 'QA_Multi Purchase Import' when missing (kept as QA data).
// Expected: the new ledger is created and mapped; the Item Mapping window opens. The import is not finished (Esc).
// Destructive: creates one supplier ledger QA_Sup094_<time> (kept, QA_ test data).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as imp from '../../lib/importSteps';
import { writeXlsx } from '../../lib/xlsxFile';

const METHOD = 'QA_Multi Purchase Import';
const MAP: Record<string, RegExp> = {
  'Bill No': /^bill (no\.?|number)$/i,
  'Bill Date': /^bill date$/i,
  'Party Name': /^party name$/i,
  'Item Name': imp.FIELD.item,
  Qty: imp.FIELD.qty,
  Rate: imp.FIELD.rate,
};

test('Un-mapped party in a multi-bill import can be created from the Party Mapping window',
  { tag: ['@TC_CPUR_094', '@p3', '@purchase', '@import'] }, async ({ app }) => {
  test.setTimeout(25 * 60_000);
  app.meta({ id: 'TC_CPUR_094', createsData: true });
  const party = os.freshName('QA_Sup094');
  const d = new Date();
  const today = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const bill = os.freshName('QA094').replace('_', '-');
  const file = writeXlsx('QA_Multi_Purchase', [['Bill No', 'Bill Date', 'Party Name', 'Item Name', 'Qty', 'Rate'], [bill, today, party, 'QA_Item_GST12', 2, 100]]);

  await test.step('Preconditions: QA company; multi-bill Excel with a supplier name not in the books', async () => {
    await app.useCompany(os.COMPANY);
    await imp.ensureMethod(app, METHOD, file, MAP, { multiple: true });
    await app.note(`Excel: bill ${bill}, party ${party} (not in the books), QA_Item_GST12 2 x 100`);
  });

  await test.step('1. Open Import Multiple Purchase Bills from Excel', async () => {
    await imp.openTransactionImport(app);
    await app.click('xpath=//*[normalize-space(text())="Method Name"]/following::input[1]', { note: 'Method Name' });
    for (const k of METHOD) await app.page.keyboard.press(k === ' ' ? 'Space' : k);
    await app.sleep(2.5);
    const opt = `xpath=(//marg-autocomplete//*[(self::li or self::button or @role="option")][normalize-space()="${METHOD}"])[1]`;
    if (await app.page.locator(opt).count()) await app.click(opt, { note: `Method ${METHOD}` });
    else await app.press('Enter', { note: `Method ${METHOD}: Enter` });
    await app.sleep(2);
    await app.screenshot('TC_CPUR_094_txn_import');
    const up = await imp.chooseFile(app, file);
    expect(up.picker, 'the file picker opens').toBe(true);
    await app.press('F11', { note: 'F11 Import' });
    await app.sleep(5);
  });

  await test.step('2. In Party Mapping select the un-mapped party', async () => {
    await app.waitText('Party Mapping');
    await app.screenshot('TC_CPUR_094_party_mapping');
    await app.click(`xpath=(//ngb-modal-window//div[@role="row"][contains(.,"${party}")])[1]`, { insideModal: true, note: `Un-mapped party ${party}` });
    await app.sleep(1);
  });

  await test.step("3. Click 'Create Party', fill and Save", async () => {
    await app.clickText('Create Party', { insideModal: true });
    await app.waitText('Create Party');
    await app.sleep(3);
    const name = await app.page.locator('#txtlegername').inputValue().catch(() => '');
    await app.note(`Create Party: Ledger Name pre-filled '${name}'`);
    if (!name) await app.fill('#txtlegername', party, { note: `Ledger Name ${party}` });
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(4);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirm (when asked)' });
    await app.sleep(2);
    const win = (await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ');
    await app.note(`Party Mapping after Save: ${win.replace(/\s+/g, ' ').slice(0, 300)}`);
    await app.screenshot('TC_CPUR_094_party_created');
    expect(win, 'the new ledger is mapped to the file party').toContain(party);
  });

  await test.step('4. Click Import / F11', async () => {
    await app.press('F11', { note: 'Import / F11' });
    await app.sleep(5);
    await app.waitText('Item Mapping');
    await app.screenshot('TC_CPUR_094');
  });

  await test.step('The new ledger exists', async () => {
    await pur.leaveBill(app);
    await pur.openLedgerList(app, party);
    await app.assertVisible(`xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${party}"]]`, { note: `Ledger ${party} created` });
    await pur.home(app);
  });
});
