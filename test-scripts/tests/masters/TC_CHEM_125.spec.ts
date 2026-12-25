// TC_CHEM_125: Save items marked Narcotic, Schedule H and Schedule H1; flags reload on edit   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) typed the tax category key by key and picked the Narcotic / Schedule
// boxes by the first select after a label; it is replaced by the Create Item steps of masters/TC_CHEM_124 (run live
// 11-Dec-2026: Unit 1st -> Unit-2 -> Unit in Decimal -> HSN/SAC -> Tax Category -> Company, Schedule Drug #scheduleDrugLinkid,
// Item List edit button Grideditbtn -> 'Modify Item').
// Company: QA Chemist (Chemist trade, business type 5).
// Test data the script makes itself: three new items QA_NARCO_ITEM_<time>, QA_SCHH_ITEM_<time>, QA_SCHH1_ITEM_<time> (the
// sheet's names with a run stamp), deleted at the end.
// Data notes: Narcotic is its own box on Create Item (select #narcotic, createitem.component.html); the sheet marks it
// UNVERIFIED whether Narcotic is its own field or a Schedule Drug value: the Schedule Drug list has no 'Narcotic' value
// (TC_CHEM_124: No, Yes, Schedule G, Schedule H, Schedule H1, Schedule X), so the #narcotic box is used.
// Destructive: creates three items and deletes them.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Chemist';
const itemRow = (name: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;

/** Create Item: the mandatory fields (Product, Unit 1st, HSN/SAC, Tax Category, Company) as masters/TC_CHEM_124 (live 11-Dec-2026). */
async function fillMandatoryItemFields(app: App, product: string): Promise<void> {
  await app.fill('#txtProduct', product);
  await app.click('#unit');
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.assertVisible('#secUnit:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#deciaml:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#hsn:focus');
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#taxxCategory:focus');
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txtcompName:focus');
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

/** Item List (Alt+I) > Create/F2 > mandatory fields > `flag` > F10 Save > no opening stock. */
async function createItem(app: App, name: string, flag: () => Promise<void>): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await fillMandatoryItemFields(app, name);
  await flag();
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening', { note: `${name} saved: opening stock question` });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}

/** Item List: select the item and open it for edit ('Modify Item'). */
async function openItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name);
  await app.sleep(3);
  await app.click(itemRow(name), { note: `Select ${name}` });
  await app.click(`${itemRow(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Item');
  await app.sleep(3);
  await app.assertValue('#txtProduct', name);
}

async function leaveItem(app: App): Promise<void> {
  await app.press('Escape');
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

async function deleteItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', name);
  await app.sleep(3);
  await app.click(itemRow(name), { optional: true });
  await app.click(`${itemRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
  await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
}

test('Save Items Marked Narcotic, Schedule H And H1 → QA Chemist → Create QA_NARCO_ITEM Narcotic Yes → Create QA_SCHH_ITEM Schedule H → Create QA_SCHH1_ITEM Schedule H1 → Reopen Each → Flags Kept',
  { tag: ['@TC_CHEM_125', '@p2', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_125', createsData: true });
  const narco = os.freshName('QA_NARCO_ITEM');
  const schH = os.freshName('QA_SCHH_ITEM');
  const schH1 = os.freshName('QA_SCHH1_ITEM');

  try {
    await app.useCompany(CO);

    await test.step('1-2. Master > Inventory Master > Item > Create; Name QA_NARCO_ITEM, set Narcotic = Yes, fill unit / GST; press F10 to save', async () => {
      await createItem(app, narco, async () => {
        await app.select('#narcotic', 'Yes', { note: 'Narcotic = Yes' });
        await app.assertValue('#narcotic', 'Yes');
      });
    });

    await test.step('3. Create QA_SCHH_ITEM with Schedule Drug = Schedule H; F10', async () => {
      await createItem(app, schH, async () => {
        await app.select('#scheduleDrugLinkid', 'Schedule H', { note: 'Schedule Drug = Schedule H' });
        await app.assertValue('#scheduleDrugLinkid', 'Schedule H');
      });
    });

    await test.step('4. Create QA_SCHH1_ITEM with Schedule Drug = Schedule H1; F10', async () => {
      await createItem(app, schH1, async () => {
        await app.select('#scheduleDrugLinkid', 'Schedule H1', { note: 'Schedule Drug = Schedule H1' });
        await app.assertValue('#scheduleDrugLinkid', 'Schedule H1');
      });
    });

    await test.step('5-6. In the Item list select each item and open it for edit; read the Narcotic / Schedule Drug field', async () => {
      await openItem(app, narco);
      await app.assertValue('#narcotic', 'Yes', { note: `${narco}: Narcotic = Yes on edit` });
      await leaveItem(app);
      await openItem(app, schH);
      await app.assertValue('#scheduleDrugLinkid', 'Schedule H', { note: `${schH}: Schedule Drug = Schedule H on edit` });
      await leaveItem(app);
      await openItem(app, schH1);
      await app.assertValue('#scheduleDrugLinkid', 'Schedule H1', { note: `${schH1}: Schedule Drug = Schedule H1 on edit` });
      await app.screenshot('TC_CHEM_125');
      await leaveItem(app);
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      for (const n of [narco, schH, schH1]) await deleteItem(app, n);
      await os.home(app);
    });
  }
});
