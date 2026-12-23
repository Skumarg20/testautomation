// TC_MSTR_104: Create a second customer with an existing mobile number   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: the precondition customer QA_Cust_MSTR_104_<time> (the sheet's QA-<run>-Cust of
// TC_MSTR_102) with a new 10-digit mobile per run (the sheet's 9876500101), then the second name <name>2 (QA-<run>-Cust2).
// Expected (sheet): the duplicate mobile is refused or the existing customer is loaded - one customer per mobile; a
// defect if two customers with the same mobile are saved.
// Setting: "Customer & Patient Master" = Yes (QA baseline No): set, and put back to No by the fixture after the test.
// Screens: the Customer list by the side-menu search (as masters/TC_CMAS_124, passed); 'Create Customer' with #txtMobileNo,
// #txtName, F10 on the name (sales/TC_GRBI_046, passed from the bill); the list's search box (sales/TC_CHEM_068).
// Company: QA Billing General (sheet).
// Destructive: creates one or two customers (they stay; fresh mobiles each run).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder^="Search" i]:not(#controlRoomSearchField) >> visible=true';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Create a second customer with an existing mobile number → refused or the existing customer is loaded → one customer per mobile',
  { tag: ['@TC_MSTR_104', '@p2', '@masters', '@customer'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_104', createsData: true });
  const name = os.freshName('QA_Cust_MSTR_104');
  const name2 = `${name}2`;
  const mobile = `9${Date.now().toString().slice(-9)}`;
  let loaded = '';
  let said = '';

  await app.useCompany(COMPANY);
  await app.setSetting('Customer & Patient Master = Yes');
  // precondition: customer QA-<run>-Cust with the mobile exists (TC_MSTR_102)
  await customerList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Customer');
  await app.sleep(2);
  await app.fill('#txtMobileNo', mobile, { note: `Mobile No. ${mobile}` });
  await app.press('Tab', { target: '#txtMobileNo' });
  await app.fill('#txtName', name, { note: `Name ${name}` });
  const first = await saveF10(app);
  halt(app);
  expect(first, `precondition: ${name} with mobile ${mobile} is saved`).toMatch(/success/i);

  await test.step('1. Open Master > Other Master > Customer and press F2', async () => {
    await customerList(app);
    await app.press('F2', { note: 'Create (F2)' });
    await app.waitText('Create Customer');
    await app.sleep(2);
  });

  await test.step('2. Mobile No.: 9876500101 and press Tab', async () => {
    await app.fill('#txtMobileNo', mobile, { note: `Mobile No. ${mobile} (the existing one)` });
    const toasts = os.watchToasts(app);
    await app.press('Tab', { target: '#txtMobileNo' });
    await app.sleep(2.5);
    said = await toasts();
  });

  await test.step('3. Watch whether the existing customer is loaded or a message appears', async () => {
    halt(app);
    loaded = (await app.page.locator('#txtName').inputValue().catch(() => '')).trim();
    const win = ((await app.page.locator(`${MODAL}:visible`).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    await app.screenshot('TC_MSTR_104_after_tab');
    await app.note(`After Tab: Name box '${loaded}', toasts '${said || '(none)'}', window '${win.slice(0, 200)}'`);
  });

  await test.step('4. Name: QA-<run>-Cust2; click Save', async () => {
    if (await app.page.locator('#txtName:visible').count()) {
      await app.fill('#txtName', name2, { note: `Name ${name2}` });
      said = `${said} ${await saveF10(app)}`.trim();
    }
    await app.note(`Save of a second customer on mobile ${mobile}: ${said || '(no message)'}`);
  });

  await test.step('5. Search 9876500101 in the Customer List and count rows', async () => {
    await customerList(app);
    await app.fill(SEARCH, mobile, { note: `Search ${mobile}` });
    await app.sleep(3);
    halt(app);
    const rows = await rowsWith(app, mobile);
    await app.screenshot('TC_MSTR_104_list');
    expect(rows.length, `one customer per mobile: exactly one row with ${mobile} (two saved = defect)`).toBe(1);
    await os.home(app);
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** Dashboard, then Master > Other Master > Customer by the side-menu search: the Customer List. */
async function customerList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Customer', { insideModal: true, note: 'Menu search: Customer' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Other Master / Customer"]', { insideModal: true, note: 'Master > Other Master > Customer' });
  await app.waitText('Customer');
  await app.sleep(3);
}

/** F10 on the customer's Name box; returns the toasts (waits up to 8 s for the first one). */
async function saveF10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { target: '#txtName', note: 'Save (F10)' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Texts of the list rows (outside popups) that hold `text` (a pinned column and the rest joined by row-index). */
async function rowsWith(app: App, text: string): Promise<string[]> {
  const rows = await app.page.evaluate((n) => {
    const by: Record<string, string[]> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      (by[k] = by[k] || []).push(((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
    });
    return Object.values(by).map((p) => p.join(' ')).filter((x) => x.includes(n));
  }, text).catch(() => [] as string[]);
  await app.note(`Rows with ${text}: ${JSON.stringify(rows)}`);
  return rows;
}
