// TC_CACC_248: Outstanding report configuration shows Party Address and Contact Name / Phone columns   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_CACC_248_<time> (the sheet's QA_Party_Debtor) with
// address 'QA Addr 248 <time>', contact first name 'QAContact248' and a test mobile, and one credit bill of 1,000
// (QA_Item_Exempt 20 x 50), so the address / contact shown and the amount are known.
// Data notes: company QA GST Billing General (os.COMPANY). The settings are the Configure window 'Outstanding Report
// Configuration' > 'Party Address' (260) / 'Contact Name/Phone' (261), set with app.setSetting as accounting/FE_OS_058 does;
// the fixture puts back every setting the test changed. Party creation as os.createParty (seen live) plus the address and
// contact boxes.
// QUESTION: the ledger's Address box id is not recorded (found by its caption 'Address'); contact name = #txtFirstName
// (backend/knowledge/accounts.yaml).
// Destructive: creates a party and a sale bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const ADDR = 'Outstanding Report Configuration > Party Address';
const CONTACT = 'Outstanding Report Configuration > Contact Name/Phone';
const addrHead = (h: string) => /address/i.test(h);
const contactHead = (h: string) => /contact|phone/i.test(h);

/** In the open Select Party window: Create/F2 a new debtor with address, contact name and mobile (os.createParty + 2 boxes). */
async function createPartyWithContact(app: App, party: string, address: string, contact: string): Promise<string> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.fill('xpath=(//ngb-modal-window//*[starts-with(normalize-space(text()),"Address")]/following::*[self::input or self::textarea][1])[1]', address, { insideModal: true, note: `Address ${address}` });
  await app.fill('#txtFirstName', contact, { insideModal: true, note: `Contact name ${contact}` });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, note: 'Mobile' });
  const mobile = (await app.page.locator('#txtMobile').first().inputValue().catch(() => '')).trim();
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.pickParty(app, party);
  return mobile;
}

async function partyRow(app: App, party: string, bill: string, shot: string): Promise<{ g: rs.Grid; row: rs.GridRow | undefined }> {
  await rs.billWise(app, party);
  const g = await rs.readGrid(app);
  await app.screenshot(shot);
  await app.note(`Columns: ${JSON.stringify(g.heads)}`);
  return { g, row: rs.billRows(g).find((r) => r.BillNo === bill) };
}

test('Outstanding report configuration shows Party Address and Contact Name / Phone columns',
  { tag: ['@TC_CACC_248', '@p3', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_248', createsData: true });
  const party = os.freshName('QA_Party_CACC_248');
  const address = `QA Addr 248 ${party.slice(-8)}`;
  const contact = 'QAContact248';
  let mobile = '';
  let bill = '';

  await test.step('Precondition: QA_Party_Debtor has address and contact name / phone filled and open bills', async () => {
    await app.useCompany(os.COMPANY);
    await os.newSaleBill(app);
    mobile = await createPartyWithContact(app, party, address, contact);
    await app.assertValue('[formcontrolname="ledgerName"]', party);
    await os.itemLine(app, 1000);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    await os.saveBill(app);
  });

  await test.step("1-2. Open Settings > Control Room > Configure and search 'Outstanding Report Configuration'; set 'Party Address' (setting 260) = Yes and 'Contact Name/Phone' (261) = Yes; Save.", async () => {
    await app.setSetting(`${ADDR} = Yes`);
    await app.setSetting(`${CONTACT} = Yes`);
  });

  let amountYes = NaN;
  await test.step('3-4. Open Report > Combined Report > Accounts tab > Outstanding Report > Receivable > Ledger Wise for QA_Party_Debtor; look at the columns.', async () => {
    const { g, row } = await partyRow(app, party, bill, 'TC_CACC_248_yes');
    const ha = g.heads.find(addrHead);
    const hc = g.heads.find(contactHead);
    expect(ha, 'with Yes the report shows a Party Address column').toBeTruthy();
    expect(hc, 'with Yes the report shows a Contact Name / Phone column').toBeTruthy();
    expect(row, 'the bill is listed').toBeTruthy();
    const all = Object.values(row!).join(' | ') + ' | ' + g.rows.map((r) => `${r[ha!] ?? ''} ${r[hc!] ?? ''}`).join(' | ');
    expect(all, 'the party address is shown').toContain(address);
    expect(all.includes(contact) || (mobile !== '' && all.includes(mobile)), 'the contact name / phone is shown').toBe(true);
    amountYes = os.num(row!['col:Outstanding']);
    expect(amountYes, 'the bill amount is 1,000').toBe(1000);
  });

  await test.step('5. Set both settings back to No; Save; reopen the report.', async () => {
    await app.setSetting(`${ADDR} = No`);
    await app.setSetting(`${CONTACT} = No`);
    const { g, row } = await partyRow(app, party, bill, 'TC_CACC_248_no');
    expect(g.heads.some(addrHead), 'with No the Party Address column is hidden').toBe(false);
    expect(g.heads.some(contactHead), 'with No the Contact Name / Phone column is hidden').toBe(false);
    expect(os.num(row?.['col:Outstanding']), 'amounts do not change').toBe(amountYes);
  });

  await rs.home(app);
});
