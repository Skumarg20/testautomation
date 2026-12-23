// TC_MCAU_001: Company create: business type list offers Automobile, Mobile Trade and Computer Hardware   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Read-only: the Create Company window is opened and closed; the company is NOT saved (every Company/Save request is aborted). Proven by watching the app's calls: no
// Company/Save (nor Company/CheckDuplicateData, the first call of a save, backend/knowledge/masters_admin.yaml) is sent.
// Screens / selectors: Profile icon #dropdownMenuButton > Switch #switchOnly > /user-company "Organisation List" with the
// "Create/F2" button (live, backend/knowledge/e2e_specs/company-switch.md and TC_COMP_001). The Business Type field: the first
// select / ng-select / input after the text 'Business Type' (UNVERIFIED on screen: the sheet's own label); a native select is read
// from its options, any other dropdown is opened (click, then Spacebar as the sheet says) and its listed options are read.
// A leading placeholder option ('Select ...' or empty) is not counted as a business type.
// Expected list (sheet; CompanyStaticData.cs:34 filter ids 5, 13, 3, 17, 2, 8, 12, 19).
// Test data: none. Not destructive. The run starts in QA GST Billing General and opens it again at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { dismissModal } from '../../lib/safety';

const CO = os.COMPANY;
// formcontrolname 'bustype': code KB (company-and-platform-masters.md 3.4, as TC_CMAS_210); else the field after the label
const BT = 'xpath=(//*[@formcontrolname="bustype"] | //*[contains(normalize-space(text()),"Business Type")]/following::*[self::select or self::ng-select or self::input][1])[1]';
const SAVE_API = /\/company\/save\b/i;
const CREATE = 'xpath=(//button[contains(normalize-space(),"Create")])[1]';
const LIST = '[role=option]:visible, ng-dropdown-panel .ng-option:visible, li.ui-menu-item:visible, .mat-option:visible';
const EXPECTED = ['Billing [General]', 'Chemist [Pharmacy]', 'Pharma Distribution [Batch]', 'Supermarket/Grocery', 'Automobile', 'Garment',
  'Mobile Trade', 'Computer Hardware'];
const NOT_OFFERED = ['Accounting', 'Jewellery', 'Hotel & Resorts', 'Hotel'];
const key = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const isPlaceholder = (t: string) => !t.trim() || /^[-\s]*select\b/i.test(t.trim());

/** Every entry of the Business Type list (placeholder left out). */
async function businessTypes(app: App): Promise<string[]> {
  await app.assertVisible(BT, { note: 'the Business Type field' });
  const el = app.page.locator(BT).first();
  let got = await el.evaluate((e) => (e instanceof HTMLSelectElement ? [...e.options].map((o) => o.text.trim()) : null));
  if (got === null) {
    await app.click(BT, { note: 'Click the Business Type dropdown' });
    await app.sleep(1);
    got = (await app.page.locator(LIST).allInnerTexts()).map((t) => t.trim());
    if (!got.length) {
      await app.press(' ', { note: 'Spacebar on Business Type opens the list' });
      await app.sleep(1);
      got = (await app.page.locator(LIST).allInnerTexts()).map((t) => t.trim());
    }
  }
  return got.filter((t) => !isPlaceholder(t));
}

test('Company create: business type list offers Automobile, Mobile Trade and Computer Hardware',
  { tag: ['@TC_MCAU_001', '@p2', '@company', '@create-company'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_001', createsData: false });
  const page = app.page;
  const saves: string[] = [];
  page.on('request', (r) => { if (/Company\/(Save|CheckDuplicateData)/i.test(r.url())) saves.push(`${r.method()} ${r.url()}`); });
  // SAFETY: a company is never saved by this case - every Company/Save request is aborted for the whole test
  const guard = async (route: Route) => { await route.abort(); };
  await page.route(SAVE_API, guard);
  let types: string[] = [];

  try {
    await test.step('1. Log in to MargBooks with the QA admin user', async () => {
      await app.useCompany(CO);
    });

    await test.step("2. Open Company > Create Company; the 'Create Company' window opens", async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile icon' });
      await app.click('#switchOnly', { note: 'Switch: the Organisation List' });
      await page.waitForURL(/\/user-company/, { timeout: 60000 });
      await app.waitText('Organisation List');
      await app.click(CREATE, { note: 'Create/F2' });
      await app.waitText('Create Company');
      await app.assertText('Create Company', { note: "the 'Create Company' window opens" });
    });

    await test.step("3. Find the 'Business Type' field", async () => {
      await app.assertVisible(BT, { note: "the 'Business Type' field" });
    });

    await test.step('4-5. Click the Business Type dropdown (or press Spacebar on it) to open the list; read every entry in the list and count them', async () => {
      types = await businessTypes(app);
      await app.note(`Business Type offers ${types.length}: ${types.join(' | ')}`);
      await app.screenshot('TC_MCAU_001_business_types');
      expect.soft(types.length, 'the list has exactly 8 entries').toBe(8);
      expect.soft(types.map(key).sort(), 'Billing [General], Chemist [Pharmacy], Pharma Distribution [Batch], Supermarket/Grocery, Automobile, Garment, Mobile Trade, Computer Hardware')
        .toEqual(EXPECTED.map(key).sort());
      const soft = types.filter((t) => NOT_OFFERED.some((n) => key(t).startsWith(key(n))));
      expect.soft(soft, 'Accounting, Jewellery, Hotel & Resorts and other soft-deleted types are NOT in the list').toEqual([]);
    });

    await test.step('6. Press Esc / Close without saving the company', async () => {
      await app.press('Escape', { note: 'Esc: close the list' });
      await app.sleep(1);
      await app.press('Escape', { note: 'Esc: close Create Company without saving' });
      await app.sleep(1.5);
      await dismissModal(page);   // a "leave without saving?" question is answered without saving
      expect(saves, 'No company is created (no Company/Save call)').toEqual([]);
      await app.goto('/dashboard');
      await app.useCompany(CO, { noBaseline: true });
    });
  } finally {
    await page.unroute(SAVE_API, guard);
  }
});
