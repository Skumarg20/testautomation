// TC_CMAS_108: Create a Manufacturer with name, address, e-mail and mobile   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Manufacturer Required = Yes is set (No in the baseline; the fixture puts it back).
// Test data the script makes itself: a NEW manufacturer QA_MFR_108_<time> (instead of the fixed QA_MFR_1), with the sheet's
// address, e-mail qa.mfr@example.com and mobile 9000000001 (test values, nothing is sent). Deleted at the end.
// Selectors: side-menu search 'Manufacturer' > 'Master / Inventory Master / Manufacturer', M.F.R. Name #txtName, Create/F2,
// Save F10 (backend/knowledge/inventory.yaml); list row Edit/Delete + 'Are you sure you want to delete' (masters/TC_CMAS_090).
// TODO live: Address, Email ID, Mobile and Country have no known ids (KB: add.mfr.component.ts fields M.F.R. Name, More
// Option, Country, State, Address, Email ID, Mobile, Website); they are found by their labels in the same form as #txtName.
// 'More Option' is ticked only when the Address box is not shown without it.
// Destructive: creates one manufacturer, deleted again.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const NAME = '#txtName';
/** the box after the label `text` in the same form as the M.F.R. Name box */
const field = (text: string) =>
  `xpath=(//*[@id="txtName"]/ancestor::*[.//*[starts-with(normalize-space(text()),"${text}")]][1]//*[not(self::script)][starts-with(normalize-space(text()),"${text}")]/following::*[self::input or self::select or self::textarea][1])[1]`;
const MORE = 'xpath=(//*[@id="txtName"]/ancestor::*[.//*[contains(normalize-space(text()),"More Option")]][1]//*[contains(normalize-space(text()),"More Option")])[1]';
const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

async function mfrList(app: App, search?: string): Promise<void> {
  await menu(app, 'Manufacturer', 'Master / Inventory Master / Manufacturer');
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

/** Value of a box, or the shown option of a select ('' when not read). */
async function shown(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => {
    if (e.tagName === 'SELECT') { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }
    return String((e as HTMLInputElement).value ?? '').trim();
  }).catch(() => '');
}

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the Manufacturer window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test('Create a Manufacturer with name, address, e-mail and mobile → Manufacturer Create QA_MFR_108 → Country already India → F10 Record Saved Successfully → listed → reopened keeps address, e-mail, mobile',
  { tag: ['@TC_CMAS_108', '@p2', '@masters', '@manufacturer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_108', createsData: true });
  const mfr = os.freshName('QA_MFR_108');
  const addr = 'QA Test Address 1';
  const email = 'qa.mfr@example.com';
  const mobile = '9000000001';

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Manufacturer Required = Yes');
    });

    await test.step('2-3. Open Master > Inventory Master > Manufacturer, click Create; M.F.R. Name: QA_MFR_1', async () => {
      await mfrList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill(NAME, mfr, { note: `M.F.R. Name ${mfr}` });
      if (!(await app.page.locator(field('Address')).first().isVisible().catch(() => false))) {
        await app.click(MORE, { note: 'More Option (shows the address and contact boxes)' });
        await app.sleep(1.5);
      }
    });

    await test.step('4-6. Address line 1: QA Test Address 1; Email ID: qa.mfr@example.com; Mobile: 9000000001', async () => {
      await app.fill(field('Address'), addr, { note: `Address line 1: ${addr}` });
      await app.fill(field('Email'), email, { note: `Email ID: ${email}` });
      await app.fill(field('Mobile'), mobile, { note: `Mobile: ${mobile}` });
    });

    await test.step('7. Look at Country before saving', async () => {
      const country = await shown(app, field('Country'));
      await app.note(`Country before saving: '${country}'`);
      if (!app.failed) expect(country, 'Country is already the company country (India) without being picked').toMatch(/^india$/i);
    });

    await test.step('8. Press F10 (or click Save)', async () => {
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await closeWindow(app);
      await mfrList(app, mfr);
      await app.assertVisible(`xpath=${rowX(mfr)}`, { note: `${mfr} listed` });
    });

    await test.step('9. Reopen QA_MFR_1 and read the fields', async () => {
      await app.click(`xpath=${rowX(mfr)}`);
      await app.click(`xpath=${rowX(mfr)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${mfr}` });
      await app.sleep(2.5);
      await app.assertValue(NAME, mfr);
      if (!(await app.page.locator(field('Address')).first().isVisible().catch(() => false))) {
        await app.click(MORE, { note: 'More Option' });
        await app.sleep(1.5);
      }
      const got = { addr: await shown(app, field('Address')), email: await shown(app, field('Email')), mobile: await shown(app, field('Mobile')) };
      await app.note(`Reopened: ${JSON.stringify(got)}`);
      if (!app.failed) {
        expect(got.addr, 'Address kept as typed').toBe(addr);
        expect(got.email, 'e-mail kept as typed').toBe(email);
        expect(got.mobile, 'mobile kept as typed').toBe(mobile);
      }
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await mfrList(app, mfr);
      await app.click(`xpath=${rowX(mfr)}`, { optional: true });
      await app.click(`xpath=${rowX(mfr)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${mfr}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
