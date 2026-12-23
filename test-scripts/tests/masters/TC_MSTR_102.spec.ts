// TC_MSTR_102: Enable the customer module, then create a customer: mobile, ID, name, gender, age, ledger, address, pin, e-mail, WhatsApp   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: the customer QA_Cust_MSTR_102_<time> (the sheet's QA-<run>-Cust) with a new 10-digit
// mobile per run (the sheet's 9876500101 would be taken after the first run) used for Mobile No. and WhatsApp No.;
// address 12 Test Street, pin 110001, e-mail qa@example.com (a reserved test domain; nothing is sent).
// Expected (sheet): the ID is filled automatically before save; the customer is saved (success toast) and listed with the
// mobile and name typed.
// Setting: Control Room "Customer & Patient Master" = Yes (QA baseline No): set by the script, put back to No by the
// fixture after the test, pass or fail (sheet: "restore it after the test").
// Screens: Master > Other Master > Customer opened by the side-menu search (hover #lft-dropdown, 'Type to search', the
// entry 'Master / Other Master / Customer'), as masters/TC_CMAS_124 (passed) opens Transport. The Create Customer form
// (#txtMobileNo, #txtName, F10 on the name) as sales/TC_GRBI_046 (passed, from the bill). The other boxes are found by
// their label text (Gender, Age, Ledger, Address, Pin No, Email ID, WhatsApp No.) - not seen live yet.
// Company: QA Billing General (sheet).
// Destructive: creates one customer in the QA company (it stays: the sheet has no delete step; a fresh name each run).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const SEARCH = 'input[placeholder^="Search" i]:not(#controlRoomSearchField) >> visible=true';
/** The box after a label with this text (a form or a window). */
const BOX = (label: string, kind = 'input') => `xpath=(//*[normalize-space(text())="${label}" or normalize-space(text())="${label} *" or normalize-space(text())="${label}*"]/following::${kind}[not(@type="hidden")][1])[last()]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Enable the customer module, then create a customer: mobile, ID, name, gender, age, ledger, address, pin, e-mail, WhatsApp → ID filled before save → saved and listed with the mobile and name',
  { tag: ['@TC_MSTR_102', '@p2', '@masters', '@customer'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_102', createsData: true });
  const name = os.freshName('QA_Cust_MSTR_102');
  const mobile = `9${Date.now().toString().slice(-9)}`;
  let said = '';

  await app.useCompany(COMPANY);

  await test.step('1. Settings > Control Room > Configure, search "Customer", set "Customer & Patient Master" = Yes, Esc, Save, Ok', async () => {
    await app.setSetting('Customer & Patient Master = Yes');
    await app.assertSetting('Customer & Patient Master = Yes');
  });

  await test.step('2. Open Master > Other Master > Customer; the Customer List opens', async () => {
    await customerList(app);
  });

  await test.step('3. Press F2 (Create)', async () => {
    await app.press('F2', { note: 'Create (F2)' });
    await app.waitText('Create Customer');
    await app.sleep(2);
  });

  await test.step('4. Mobile No.: 9876500101; read the ID field (auto-filled)', async () => {
    await app.fill('#txtMobileNo', mobile, { note: `Mobile No. ${mobile}` });
    await app.press('Tab', { target: '#txtMobileNo' });
    await app.sleep(1.5);
    halt(app);
    const id = (await app.page.locator(BOX('ID')).inputValue().catch(() => '')).trim();
    await app.note(`ID before save: '${id}'`);
    expect(id, 'the ID is filled automatically before save').not.toBe('');
  });

  await test.step('5. Name: QA-<run>-Cust; Gender: Male; Age: 45', async () => {
    await app.fill('#txtName', name, { note: `Name ${name}` });
    await app.select(BOX('Gender', 'select'), 'Male', { note: 'Gender Male' });
    await app.fill(BOX('Age'), '45', { note: 'Age 45' });
  });

  await test.step('6. Ledger: keep Cash Account', async () => {
    halt(app);
    const ledger = (await app.page.locator(BOX('Ledger')).inputValue().catch(() => '')).trim();
    expect(ledger, 'Ledger is Cash Account (kept as it is)').toMatch(/^Cash Account$/i);
  });

  await test.step('7. Address: 12 Test Street; Pin No: 110001; Email ID: qa@example.com; WhatsApp No.: 9876500101', async () => {
    await app.fill(BOX('Address', '*[self::input or self::textarea]'), '12 Test Street', { note: 'Address' });
    await app.fill(BOX('Pin No'), '110001', { note: 'Pin No' });
    await app.fill(BOX('Email ID'), 'qa@example.com', { note: 'Email ID' });
    await app.fill(BOX('WhatsApp No.'), mobile, { note: `WhatsApp No. ${mobile}` });
    await app.screenshot('TC_MSTR_102_form');
  });

  await test.step('8. Click Save (F10)', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { target: '#txtName', note: 'Save (F10)' });
    for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
    await app.page.waitForTimeout(800);
    said = await toasts();
    halt(app);
    await app.note(`Save: ${said || '(no message)'}`);
    expect(said, 'the customer is saved (success toast)').toMatch(/success/i);
  });

  await test.step('9. Search the customer in the Customer List', async () => {
    await customerList(app);
    await app.fill(SEARCH, name, { note: `Search ${name}` });
    await app.sleep(3);
    halt(app);
    const rows = await rowsWith(app, name);
    await app.screenshot('TC_MSTR_102_list');
    expect(rows.length, `${name} is listed once`).toBe(1);
    expect(rows[0], `${name} is listed with the mobile ${mobile}`).toContain(mobile);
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

/** Texts of the list rows (outside popups) that hold `name`. */
async function rowsWith(app: App, name: string): Promise<string[]> {
  const rows = await app.page.evaluate((n) => {
    const by: Record<string, string[]> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      (by[k] = by[k] || []).push(((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
    });
    return Object.values(by).map((p) => p.join(' ')).filter((x) => x.includes(n));
  }, name).catch(() => [] as string[]);
  await app.note(`Rows with ${name}: ${JSON.stringify(rows)}`);
  return rows;
}
