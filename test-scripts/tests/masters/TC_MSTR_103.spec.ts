// TC_MSTR_103: Create a customer from the sale bill without leaving the billing screen   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: the customer QA_BillCust_MSTR_103_<time> (the sheet's QA-<run>-BillCust) with a new
// 10-digit mobile per run (the sheet's 9876500102 would be taken after the first run), Gender Male, Age 45.
// Expected (sheet): the create popup opens over the bill and the billing screen is not left; after save the new
// customer's name and mobile are filled on the bill; the customer is listed in Master > Other Master > Customer.
// Step 6 takes the sheet's "or Esc to discard": the bill is not saved (no stock is used).
// Settings: "Customer & Patient Master" = Yes (QA baseline No: set, and put back by the fixture after the test) and
// "Customer Name" = Yes (QA baseline Yes; ensured).
// Screens: the bill's customer boxes [formcontrolname="patientMobileNo"] / [formcontrolname="PatientName"], an unknown
// number + Enter -> 'Create Customer' (#txtMobileNo, #txtName, F10) as sales/TC_GRBI_046 (passed in QA Grocery); a bill
// that opens 'Select Party' first gets the Cash ledger (the customer case needs no credit party). The Customer list by
// the side-menu search as masters/TC_CMAS_124 (passed) opens Transport. Gender / Age boxes by their label (not seen live).
// Company: QA Billing General (sheet).
// Destructive: creates one customer (it stays; a fresh name each run); the bill is discarded.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const MODAL = 'ngb-modal-window';
const MOBILE = '[formcontrolname="patientMobileNo"]';
const NAME = '[formcontrolname="PatientName"]';
const SEARCH = 'input[placeholder^="Search" i]:not(#controlRoomSearchField) >> visible=true';
const BOX = (label: string, kind = 'input') => `xpath=(//${MODAL}//*[normalize-space(text())="${label}" or normalize-space(text())="${label} *" or normalize-space(text())="${label}*"]/following::${kind}[not(@type="hidden")][1])[last()]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Create a customer from the sale bill without leaving the billing screen → new mobile on the bill → Create Customer over the bill → saved → name and mobile on the bill → listed in the Customer master',
  { tag: ['@TC_MSTR_103', '@p2', '@masters', '@customer'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_103', createsData: true });
  const name = os.freshName('QA_BillCust_MSTR_103');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  let billUrl = '';

  await app.useCompany(COMPANY);
  await app.setSetting('Customer & Patient Master = Yes');
  await app.ensureSetting('Customer Name = Yes');

  await test.step('1. Open Sale > Bill', async () => {
    await os.home(app);
    await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
    await app.waitText('Invoice Value');
    await app.sleep(4);
    if (await os.seen(app, 'Select Party')) {
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, 'Cash', { insideModal: true, note: 'Search Cash' });
      await app.sleep(2.5);
      await app.click(`xpath=(//${MODAL}//div[@role="gridcell"][starts-with(normalize-space(),"Cash")])[1]`, { insideModal: true, note: 'The Cash ledger' });
      await app.press('Enter', { note: 'Take the Cash ledger' });
      await app.sleep(2.5);
    }
    billUrl = app.page.url();
  });

  await test.step('2. In the customer Mobile field type a new mobile 9876500102', async () => {
    await app.click(MOBILE, { note: 'Customer Mobile' });
    await app.fill(MOBILE, mobile, { note: `Mobile ${mobile}` });
    await app.press('Enter', { target: MOBILE });
    await app.sleep(2);
  });

  await test.step('3. When it is not found, choose Create (F2) in the popup', async () => {
    if (!(await os.seen(app, 'Create Customer'))) await app.press('F2', { note: 'Create (F2) in the not-found popup' });
    await app.waitText('Create Customer');
    await app.sleep(1.5);
    halt(app);
    await app.screenshot('TC_MSTR_103_create_popup');
    expect(await app.page.locator(`${MODAL}:visible`).count(), 'the create popup opens (a window over the bill)').toBeGreaterThan(0);
    expect(app.page.url(), 'the billing screen is not left').toBe(billUrl);
    await expect(app.page.locator(MOBILE).first(), 'the bill stays open under the popup').toBeAttached();
  });

  await test.step('4. Fill Name QA-<run>-BillCust, Gender, Age; Save', async () => {
    await app.assertValue('#txtMobileNo', mobile, { note: 'the typed mobile is carried into the window' });
    await app.fill('#txtName', name, { insideModal: true, note: `Name ${name}` });
    await app.select(BOX('Gender', 'select'), 'Male', { note: 'Gender Male' });
    await app.fill(BOX('Age'), '45', { insideModal: true, note: 'Age 45' });
    await app.press('F10', { target: '#txtName', note: 'Save the customer' });
    await app.sleep(3);
  });

  await test.step('5. Look at the customer fields on the bill', async () => {
    halt(app);
    await app.screenshot('TC_MSTR_103_bill');
    expect(await app.page.locator('#txtMobileNo:visible').count(), 'the Create Customer window is closed').toBe(0);
    expect(app.page.url(), 'still on the billing screen').toBe(billUrl);
    expect((await app.page.locator(NAME).first().inputValue()).trim(), "the new customer's name is filled on the bill").toBe(name);
    expect((await app.page.locator(MOBILE).first().inputValue()).trim(), "the new customer's mobile is filled on the bill").toBe(mobile);
  });

  await test.step('6. Add item QA_Item_GST12 qty 1 and save the bill (F10), or Esc to discard', async () => {
    await os.home(app);   // Esc, "exit without saving?" Yes: the bill is discarded (the sheet's "or Esc to discard")
    // expected 3: the customer is listed in Master > Other Master > Customer
    await os.home(app);
    await app.hover('#lft-dropdown', { note: 'Side menu' });
    await app.sleep(1);
    await app.fill('input[placeholder="Type to search"]', 'Customer', { insideModal: true, note: 'Menu search: Customer' });
    await app.sleep(2);
    await app.click('xpath=//p[normalize-space()="Master / Other Master / Customer"]', { insideModal: true, note: 'Master > Other Master > Customer' });
    await app.waitText('Customer');
    await app.sleep(3);
    await app.fill(SEARCH, name, { note: `Search ${name}` });
    await app.sleep(3);
    halt(app);
    // a pinned column and the other columns are separate row elements with the same row-index: join them
    const rows = await app.page.evaluate((n) => {
      const by: Record<string, string[]> = {};
      document.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
        const k = r.getAttribute('row-index') || '';
        (by[k] = by[k] || []).push(((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
      });
      return Object.values(by).map((p) => p.join(' ')).filter((t) => t.includes(n));
    }, name);
    await app.screenshot('TC_MSTR_103_customer_list');
    expect(rows.length, `${name} is listed in Master > Other Master > Customer`).toBeGreaterThan(0);
    expect(rows.join(' '), `with the mobile ${mobile}`).toContain(mobile);
    await os.home(app);
  });
});
