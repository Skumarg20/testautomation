// TC_CHEM_008: D.L. No. Required? = Yes shows the Licence Info tab with DL No. on Create Ledger   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run); its selectors are kept: Alt+L 'Ledger Master', F2 'Create Party',
// tab links //a[text], #drpAccountGroup. The DL expiry box id #txtDLExpiryDate comes from the sheet ref (newmarg e2e
// accountsmaster.spec.ts TC-0426); the field headings 'DL. No.' / 'Exp. Date' are the sheet's words.
// Test data: none (the form is left without saving).
// Setting: 'D.L. No. Required?' = Yes is the precondition: made sure with ensureSetting (journaled, put back by the fixture).
// Destructive: no data saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const TABS = ['Licence Info', 'Contact Info', 'Bank Details', 'Loyalty Details', 'Others'];
const GROUP = '#drpAccountGroup';

/** Group box = `group` (a select or a lookup box). */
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

test('D.L. No. Required? = Yes shows the Licence Info tab with DL No. on Create Ledger',
  { tag: ['@TC_CHEM_008', '@p2', '@masters', '@drug-licence'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_008', createsData: false });
  let mark = 0;

  await test.step("1. Open the company; check Control Room 'D.L. No. Required?' = Yes (search 'D.L.')", async () => {
    await app.useCompany('QA Pharma Distribution');
    await app.ensureSetting('D.L. No. Required? = Yes');
    await app.assertSetting('D.L. No. Required? = Yes');
  });

  await test.step('2. Press Alt+L (Ledger list) or go to Master > Accounts Master > Ledger', async () => {
    await os.home(app);
    await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
    await app.waitText('Ledger Master');
    await app.sleep(3);
  });

  await test.step('3. Press F2 (Create Party)', async () => {
    mark = (await getToasts(app.page)).length;
    await app.press('F2', { note: 'Create Party' });
    await app.waitText('Create Party');
    await app.sleep(2);
  });

  await test.step('4. Set Group to Sundry Debtors', async () => {
    await setGroup(app, 'Sundry Debtors');
  });

  await test.step('5. Look at the tabs below the main fields', async () => {
    for (const t of TABS) await app.assertVisible(`xpath=//a[normalize-space()="${t}"]`, { note: `tab ${t}` });
  });

  await test.step("6. Click the 'Licence Info' tab", async () => {
    await app.click('xpath=//a[normalize-space()="Licence Info"]', { note: 'Licence Info' });
    await app.sleep(1.5);
  });

  await test.step('7. Read the labels of the fields in it', async () => {
    await app.assertVisible('xpath=//label[contains(normalize-space(),"DL. No.")]', { note: "a field headed 'DL. No.'" });
    await app.assertVisible('xpath=//label[contains(normalize-space(),"DL. No.")]/following::input[1]', { note: 'its DL number box' });
    await app.assertVisible('xpath=//label[contains(normalize-space(),"Exp. Date")]', { note: "an expiry date field 'Exp. Date'" });
    await app.assertVisible('#txtDLExpiryDate', { note: 'the DL expiry date box' });
    await app.screenshot('TC_CHEM_008');
  });

  await test.step('8. Press Esc and leave without saving', async () => {
    await app.press('Escape');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
    await app.sleep(2);
    await app.assertVisible('input[placeholder="Search here.."]', { note: 'back on the Ledger list' });
    const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
    expect(said, 'nothing is saved').not.toMatch(/saved successfully/i);
    await os.home(app);
  });
});
