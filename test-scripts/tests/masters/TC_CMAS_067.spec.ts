// TC_CMAS_067: Required Country of origin in Item Master = Yes shows a Country of origin field   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it did not refresh the page after the setting change and its final put-back
// only asserted the value.
// Company: QA Billing General (sheet). Setting: Required Country of origin in Item Master (select#ddl4442, QA value No),
// changed with app.setSetting; the fixture puts the original value back after the test.
// Screens: the field is the Country lookup #countryname (backend/knowledge/inventory.yaml) or a label starting 'Country'
// (sheet: label and mandatory rule UNVERIFIED). Whether it carries a red * is written to the step log (sheet: "note").
// Expected (sheet): Yes - a Country of origin field is shown on Create Item; No - the field is hidden.
// Test data: none. Not destructive (a setting changed and put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const SETTING = 'Required Country of origin in Item Master';
const COUNTRY = 'xpath=//*[@id="countryname"] | //label[starts-with(normalize-space(),"Country")]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Is any element of `sel` visible now? */
async function anyVisible(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 10);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

async function createItemForm(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

test('Required Country of origin in Item Master = Yes shows a Country of origin field → Yes: Create Item shows Country of origin (mandatory or not noted) → No: the field is hidden',
  { tag: ['@TC_CMAS_067', '@p3', '@masters', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_067', createsData: false });

  await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
    await app.useCompany(COMPANY);
  });

  await test.step(`2-3. Open Control Room (Settings) and type '${SETTING}' in its search box; set ${SETTING} = Yes and save the Control Room`, async () => {
    await app.setSetting(`${SETTING} = Yes`);
    await app.reload();   // a changed setting shows after a refresh (reviewer, TC_CMAS_065)
    await app.sleep(6);
  });

  await test.step("4-5. Press Alt+I (or Master > Inventory Master > Item); the 'Item List' opens; press F2; 'Create Item' opens", async () => {
    await createItemForm(app);
  });

  await test.step("6. Look for a 'Country of origin' field and whether it has a red *", async () => {
    await app.screenshot('TC_CMAS_067_yes');
    halt(app);
    const shown = await anyVisible(app, COUNTRY);
    expect(shown, 'Yes: a Country of origin field is shown on Create Item').toBe(true);
    const label = (await app.page.locator('xpath=//label[starts-with(normalize-space(),"Country")]').first().innerText().catch(() => '')).trim();
    const red = await app.page.locator('xpath=//label[starts-with(normalize-space(),"Country")]//*[contains(@class,"danger") or contains(@class,"red") or normalize-space()="*"]')
      .count().catch(() => 0);
    await app.note(`Country of origin field label '${label}': ${red || label.includes('*') ? 'mandatory (red *)' : 'no red * (not mandatory)'}`);
  });

  await test.step('7. Press Esc; set the setting = No and save', async () => {
    await os.home(app);
    await app.setSetting(`${SETTING} = No`);
    await app.reload();
    await app.sleep(6);
  });

  await test.step('8. Press Alt+I, F2 and look again', async () => {
    await createItemForm(app);
    await app.screenshot('TC_CMAS_067_no');
    halt(app);
    await app.assertVisible('#txtProduct', { note: 'Create Item is drawn' });
    expect(await anyVisible(app, COUNTRY), 'No: the Country of origin field is hidden').toBe(false);
    await os.home(app);
  });
});
