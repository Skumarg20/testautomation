// TC_MSTR_105: Mobile number: 9, 10, 11 digits, letters   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: one customer try per mobile, each with its own name QA_Mob_MSTR_105_<time>_<n> and
// numbers made from the run time (the sheet's 987650010 / 9876500103 / 98765001034 would be taken after the first run):
// 9 digits, 10 digits, 11 digits (whose first 10 digits differ from the 10-digit one), and the letters abcdefghij.
// The mobile is typed key by key, as a user types it (the box may block keys or cut the length while typing).
// Expected (sheet): 10 digits are saved; 9 and 11 digits are refused or blocked by the field length; letters cannot be
// typed or are refused.
// Setting: "Customer & Patient Master" = Yes (QA baseline No): set, and put back to No by the fixture after the test.
// Screens: the Customer list by the side-menu search (as masters/TC_CMAS_124, passed); 'Create Customer' #txtMobileNo,
// #txtName, F10 on the name (sales/TC_GRBI_046, passed). The row Delete icon of the Customer list (button
// Griddeletetbtn..., the app's common list grid) and its confirmation are not seen live yet.
// Company: QA Billing General (sheet).
// Destructive: every customer saved here is deleted at the end (sheet step 6).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder^="Search" i]:not(#controlRoomSearchField) >> visible=true';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

type Try = { typed: string; kept: string; said: string; saved: boolean; name: string };

test('Mobile number: 9, 10, 11 digits, letters → 10 digits saved; 9 and 11 digits refused or cut by the field length; letters not typed or refused',
  { tag: ['@TC_MSTR_105', '@p2', '@masters', '@customer', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_105', createsData: true });
  const base = os.freshName('QA_Mob_MSTR_105');
  const t = Date.now().toString();
  const saved: string[] = [];
  let n = 0;

  /** One try: Create Customer, the mobile typed key by key, a fresh name, Save (F10). */
  const tryMobile = async (mobile: string): Promise<Try> => {
    const name = `${base}_${++n}`;
    await customerList(app);
    await app.press('F2', { note: 'Create (F2)' });
    await app.waitText('Create Customer');
    await app.sleep(2);
    await app.click('#txtMobileNo', { note: 'Mobile No.' });
    for (const ch of mobile) await app.press(ch, { target: '#txtMobileNo', note: `Mobile No.: type ${mobile}` });
    halt(app);
    const kept = (await app.page.locator('#txtMobileNo').inputValue()).trim();
    await app.press('Tab', { target: '#txtMobileNo' });
    await app.sleep(1.5);
    await app.fill('#txtName', name, { note: `Name ${name}` });
    const toasts = os.watchToasts(app);
    await app.press('F10', { target: '#txtName', note: 'Save (F10)' });
    for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
    await app.page.waitForTimeout(800);
    const said = await toasts();
    halt(app);
    const ok = /success/i.test(said);
    if (ok) saved.push(name);
    await app.note(`Mobile typed '${mobile}' -> box '${kept}' (${kept.length}); Save -> ${said || '(no message)'} (${ok ? 'SAVED' : 'not saved'})`);
    return { typed: mobile, kept, said, saved: ok, name };
  };

  try {
    await app.useCompany(COMPANY);
    await app.setSetting('Customer & Patient Master = Yes');

    await test.step('1. Open Master > Other Master > Customer and press F2', async () => {
      await customerList(app);
    });

    await test.step('2. Mobile No.: 987650010 (9 digits); fill Name; Save; read the result', async () => {
      const r = await tryMobile(`98${t.slice(-7)}`);
      expect(r.saved, '9 digits are refused (a 9-digit number cannot be cut by the field length)').toBe(false);
    });

    await test.step('3. Mobile No.: 9876500103 (10 digits); Save', async () => {
      const r = await tryMobile(`97${t.slice(-8)}`);
      expect(r.kept.length, 'the box keeps all 10 digits').toBe(10);
      expect(r.saved, '10 digits are saved').toBe(true);
    });

    await test.step('4. Mobile No.: 98765001034 (11 digits); Save', async () => {
      const r = await tryMobile(`96${t.slice(-9)}`);
      expect(r.kept.length <= 10 || !r.saved, '11 digits are refused or blocked by the field length').toBe(true);
    });

    await test.step('5. Mobile No.: type abcdefghij and see if letters are accepted', async () => {
      const r = await tryMobile('abcdefghij');
      expect(!/[a-z]/i.test(r.kept) || !r.saved, 'letters cannot be typed or are refused').toBe(true);
    });
  } finally {
    await test.step('6. Delete the customers you saved', async () => {
      await app.cleanup(async () => {
        for (const name of saved) {
          await customerList(app);
          await app.fill(SEARCH, name, { note: `Search ${name}` });
          await app.sleep(3);
          const row = `xpath=(//div[@role="row"][@row-index=(//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]/@row-index)]//button[starts-with(@id,"Griddeletetbtn")])[1]`;
          await app.click(row, { note: `Delete ${name}` });
          await app.waitText('Are you sure');
          await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
          await app.sleep(3);
        }
        await os.home(app);
      });
    });
  }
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
