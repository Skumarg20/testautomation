// TC_AUTH_029: After login the active company and FY are shown in the header   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Uses the run's shared signed-in session in the default QA company (os.COMPANY = QA GST Billing
// General; the sheet's "e.g. QA Garment" is an example of "any QA test company"). Only reads the header and Local
// Storage (LoggedInUserInfo.SelectedCompany.compname; nothing printed).
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const wrapped = (name: string) => JSON.stringify({ key: name, session: 'mb-session' });
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Lists / dropdowns open on the page now. */
const OPEN_LISTS = '.dropdown-menu.show:visible, [role="listbox"]:visible, mat-option:visible, ng-dropdown-panel:visible';

test('After login the active company and FY are shown in the header → "<company> (<code>)", "Books From 01-04-2026 to 31-03-2027", name = LoggedInUserInfo.SelectedCompany.compname',
  { tag: ['@TC_AUTH_029', '@p2', '@auth', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_029', createsData: false });
  const page = app.page;
  await app.useCompany(os.COMPANY);
  await app.openScreen('dashboard');
  const block = page.locator('#dropdownMenuLink').first();
  let name = '';

  await test.step('1. Look at the company block in the header (#dropdownMenuLink)', async () => {
    await expect(block, 'company block in the header').toBeVisible();
  });

  await test.step('2. Read the company name (#txtheadercompname) and code', async () => {
    name = (await page.locator('#txtheadercompname').first().innerText()).replace(/\s+/g, ' ').trim();
    expect(name.toLowerCase(), 'header shows the active company name').toContain(os.COMPANY.toLowerCase());
    const text = (await block.innerText()).replace(/\s+/g, ' ').trim();
    expect(text, 'header shows the company name and code, "<name> (<code>)"').toMatch(new RegExp(`${esc(os.COMPANY)}.*\\(\\s*\\S+\\s*\\)`, 'i'));
    const stored = await page.evaluate((k) => {
      const raw = window.localStorage.getItem(k);
      if (raw === null) return null;
      const info = JSON.parse(raw) as { SelectedCompany?: { compname?: string } };
      return info.SelectedCompany?.compname ?? null;
    }, wrapped('LoggedInUserInfo'));
    expect(stored, 'LoggedInUserInfo.SelectedCompany.compname is in Local Storage').not.toBeNull();
    // the header may carry the code next to the name; the name part must equal the stored compname
    expect(name.replace(/\s*\([^)]*\)\s*$/, '').trim(), 'name equals LoggedInUserInfo.SelectedCompany.compname').toBe(String(stored).trim());
  });

  await test.step('3. Read the text after "Books From"', async () => {
    await expect(page.getByText(/Books From\s*01-04-2026\s*to\s*31-03-2027/).first(),
      'header shows "Books From 01-04-2026 to 31-03-2027" (the active books year)').toBeVisible();
  });

  await test.step('4. Click the FY text and note that no list opens', async () => {
    const before = await page.locator(OPEN_LISTS).count();
    await page.getByText(/Books From/).first().click();
    await page.waitForTimeout(1500);
    expect(await page.locator(OPEN_LISTS).count(), 'no list opens on the FY text').toBeLessThanOrEqual(before);
    await app.press('Escape');
  });

  await os.home(app);
});
