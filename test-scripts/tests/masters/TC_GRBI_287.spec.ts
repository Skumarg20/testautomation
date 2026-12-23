// TC_GRBI_287: Customer ledger shows the Loyalty Details tab when Loyalty Management = Yes   (P3; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it did not check the other four tabs and had no step numbers.
// Settings: 'Loyalty Management' (QA Grocery baseline No) = Yes for steps 1-6, then No (step 7); the fixture puts the
// original value back. Done with set_setting (Control Room through its API, saved and reloaded by the library).
// Screens / selectors: Alt+L 'Ledger Master', F2 'Create Party', #drpAccountGroup, tab links //a[text] (masters/TC_CHEM_008).
// QUESTION: masters/TC_CHEM_008 (QA Pharma Distribution, Loyalty Management = No there) expects 'Loyalty Details' to be shown,
// and the sheet ref says no source shows the tab is gated by CR 4165; this spec asserts the sheet (hidden with No).
// Test data: none (the ledger form is left without saving).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Grocery';
const TABS = ['Licence Info', 'Contact Info', 'Bank Details', 'Loyalty Details', 'Others'];
const GROUP = '#drpAccountGroup';
const tab = (t: string) => `xpath=//a[normalize-space()="${t}"]`;

/** Group box = `group` (a select or a lookup box), as masters/TC_CHEM_008. */
async function setGroup(app: App, group: string): Promise<void> {
  const box = app.page.locator(GROUP).first();
  const now = app.failed ? '' : await box.evaluate((e) => (e.tagName === 'SELECT'
    ? ((e as HTMLSelectElement).options[(e as HTMLSelectElement).selectedIndex]?.text || '') : (e as HTMLInputElement).value)).catch(() => '');
  if (now.trim() !== group) {
    if (await box.evaluate((e) => e.tagName === 'SELECT').catch(() => false)) await app.select(GROUP, group, { note: `Group ${group}` });
    else {
      await app.fill(GROUP, group, { note: `Group ${group}` });
      await app.sleep(2);
      await app.click(`xpath=//*[self::li or self::button or self::a or self::div][normalize-space()="${group}"]`, { note: group });
    }
  }
  await app.assertValue(GROUP, group, { note: `Group is ${group}` });
}

/** Steps 1-3: Ledger list, F2 Create, Group Sundry Debtors. */
async function createLedgerForm(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'F2 (Create)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await setGroup(app, 'Sundry Debtors');
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
  await app.sleep(2);
}

test('Customer ledger shows the Loyalty Details tab when Loyalty Management = Yes',
  { tag: ['@TC_GRBI_287', '@p3', '@masters', '@loyalty'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_287', createsData: false });
  let mark = 0;

  await test.step('1-3. Open Master > Accounts Master > Ledger (or Alt+L); press F2 (Create); set Group to Sundry Debtors', async () => {
    await app.useCompany(CO);
    await app.ensureSetting('Loyalty Management = Yes', { note: 'precondition: Loyalty Management = Yes (put back by the fixture)' });
    mark = (await getToasts(app.page)).length;
    await createLedgerForm(app);
  });

  await test.step('4. Look at the tabs under the main fields', async () => {
    for (const t of TABS) await app.assertVisible(tab(t), { note: `With Yes: tab ${t}` });
    await app.screenshot('TC_GRBI_287_yes');
  });

  await test.step("5. Click 'Loyalty Details' and read its fields", async () => {
    await app.click(tab('Loyalty Details'), { note: 'Loyalty Details' });
    await app.sleep(1.5);
    const fields = app.failed ? [] : (await app.page.locator('xpath=//div[contains(@class,"tab-pane") and contains(@class,"active")]//label').allInnerTexts().catch(() => [] as string[]))
      .map((x) => x.trim()).filter(Boolean);
    await app.note(`Loyalty Details fields: ${fields.join(' | ') || '(none read)'}`);
    await app.screenshot('TC_GRBI_287_loyalty');
  });

  await test.step('6. Press Esc without saving', async () => {
    await leave(app);
    const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
    expect(said, 'nothing is saved (Yes form)').not.toMatch(/record saved|saved successfully/i);
  });

  await test.step('7. Set Control Room > Loyalty Management = No, save and refresh', async () => {
    await app.setSetting('Loyalty Management = No');
    await app.reload();
    await app.sleep(3);
    await app.assertSetting('Loyalty Management = No');
  });

  await test.step('8. Repeat steps 1-4', async () => {
    mark = (await getToasts(app.page)).length;
    await createLedgerForm(app);
    for (const t of TABS.filter((x) => x !== 'Loyalty Details')) await app.assertVisible(tab(t), { note: `With No: tab ${t} still shown` });
    await app.assertNotVisible(tab('Loyalty Details'), { note: "With No the 'Loyalty Details' tab is hidden" });
    await app.screenshot('TC_GRBI_287_no');
    await leave(app);
    const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
    expect(said, 'nothing is saved (No form)').not.toMatch(/record saved|saved successfully/i);
    await os.home(app);
  });
});
