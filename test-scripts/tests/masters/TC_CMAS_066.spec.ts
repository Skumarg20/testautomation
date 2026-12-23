// TC_CMAS_066: Print Name Required? and Product Alias Required? = Yes add their fields to Create Item   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run); kept from it: both settings are changed on the Control Room screen
// (lib/crUi.screenSet) because the quick change left the Product Alias dropdown empty (14-Dec-2026), and the page is
// reloaded after a change (reviewer, TC_CMAS_065).
// Reviewer remark (TestCase_withRemark (1)(Item).csv, 14-Dec-2026): "After changing Alias setting as Yes still Product
// Alias Required field not visible" - a failure on the Product Alias field with Yes is what the reviewer saw too.
// Company: QA Chemist (sheet). Settings: Print Name Required? (select#ddl1009) and Product Alias Required?
// (select#ddl4180), QA value No; the values read before the change are put back on the screen at the end (step 11).
// Screens: Print Name box #txtPrintName (backend/knowledge/inventory.yaml); Product Alias = form control ProductAlias or a
// 'Product Alias' label (createForm control list in inventory.yaml; no id known).
// Expected (sheet): Yes - Create Item shows Print Name and Product Alias; No - both are hidden.
// Test data: none. Not destructive (two settings changed and put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';
import * as cr from '../../lib/controlRoom';

const COMPANY = 'QA Chemist';
const PN = 'select#ddl1009';
const AL = 'select#ddl4180';
const PRINT_NAME = '#txtPrintName';
// QUESTION: the Product Alias control has no recorded id; taken as form control ProductAlias or its 'Product Alias' label
const ALIAS = 'xpath=//*[@formcontrolname="ProductAlias"] | //label[contains(normalize-space(),"Product Alias")]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

async function createItemForm(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Is any element of `sel` visible now? */
async function anyVisible(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 10);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

test('Print Name Required? and Product Alias Required? = Yes add their fields to Create Item → QA Chemist → both Yes: Create Item shows Print Name and Product Alias → both No: both hidden',
  { tag: ['@TC_CMAS_066', '@p3', '@masters', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_066', createsData: false });
  let pn0 = '';
  let al0 = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Chemist', async () => {
      await app.useCompany(COMPANY);
      halt(app);
      pn0 = (await cr.readSetting(app.page, 'Print Name Required?')).value;
      al0 = (await cr.readSetting(app.page, 'Product Alias Required?')).value;
      await app.note(`Before: Print Name Required? = ${pn0}, Product Alias Required? = ${al0}`);
    });

    await test.step("2-3. Open Control Room (Settings) and type 'Print Name Required?' in its search box; set Print Name Required? = Yes and save the Control Room", async () => {
      await ui.screenSet(app, PN, 'Yes', 'Print Name Required?');
    });

    await test.step("4-5. Open Control Room (Settings) and type 'Product Alias Required?' in its search box; set Product Alias Required? = Yes and save the Control Room", async () => {
      await ui.screenSet(app, AL, 'Yes', 'Product Alias Required?');
      await app.reload();
      await app.sleep(6);
    });

    await test.step("6-7. Press Alt+I (or Master > Inventory Master > Item); the 'Item List' opens; press F2; 'Create Item' opens", async () => {
      await createItemForm(app);
    });

    await test.step('8. Look for the Print Name field and the Product Alias (multi-alias) field / button', async () => {
      await app.screenshot('TC_CMAS_066_yes');
      halt(app);
      expect.soft(await anyVisible(app, PRINT_NAME), 'Yes: Create Item shows Print Name').toBe(true);
      expect.soft(await anyVisible(app, ALIAS), 'Yes: Create Item shows Product Alias').toBe(true);
    });

    await test.step('9. Press Esc; set both settings = No and save', async () => {
      await os.home(app);
      await ui.screenSet(app, PN, 'No', 'Print Name Required?');
      await ui.screenSet(app, AL, 'No', 'Product Alias Required?');
      await app.reload();
      await app.sleep(6);
    });

    await test.step('10. Press Alt+I, F2 and look again', async () => {
      await createItemForm(app);
      await app.screenshot('TC_CMAS_066_no');
      halt(app);
      await app.assertVisible('#txtProduct', { note: 'Create Item is drawn' });
      expect(await anyVisible(app, PRINT_NAME), 'No: Print Name is hidden').toBe(false);
      expect(await anyVisible(app, ALIAS), 'No: Product Alias is hidden').toBe(false);
      await os.home(app);
    });
  } finally {
    await test.step('11. Restore originals', async () => {
      await app.cleanup(async () => {
        await os.home(app);
        if (pn0) await ui.screenSet(app, PN, pn0, 'Print Name Required?');
        if (al0) await ui.screenSet(app, AL, al0, 'Product Alias Required?');
      });
    });
  }
});
