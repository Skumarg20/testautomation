// TC_CMAS_090: Delete an Agency used by an item is refused
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft, no steps; written by hand from the KB - this spec is the source)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: agency set on an item (the test creates agency QA_Ag090_{now} and item QA_Ag090_Itm_{now}; item removed at the end,
//     then the agency)
//   - Manual steps: Agency list -> QA_Agency_1 -> Delete -> Yes
// Expected:
//   - Deletion refused; the agency stays in the list (refusal text = StringResource ErrItemCompanyitemavailable, text not in the KB,
//     so the test checks the agency is still listed)
// Sources: KB simple-masters-a.md#9-part-5 (DAL delete blocked when itemmaster.itemcomplinkid uses it, ErrItemCompanyitemavailable);
//   backend/knowledge/inventory.yaml 'Company (Agency)' (#txtCName, Save F10) and Create Item (#txtcompName = Company (Agency));
//   backend/knowledge/control_room.yaml Agency Master (QA all Yes); specs copied: masters/TC_CMAS_093 (Agency menu, F2, #txtCName),
//   TC_MSTR_002 (verified Create Item), TC_MCAU_039 (list row delete + 'Are you sure you want to delete')
import { test, expect } from '../../lib/fixtures';

test('Delete an Agency used by an item is refused → QA GST Billing General → Agency F2 QA_Ag090_ → Save → Create Item QA_Ag090_Itm_ with Company QA_Ag090_ → Agency list → Delete QA_Ag090_ → Yes → agency still listed', { tag: ['@TC_CMAS_090', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_090', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Agency Master = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Master > Inventory Master > Agency -> Create
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true });
  await app.waitText('List');
  await app.sleep(2);
  await app.press('F2');
  await app.sleep(2);
  await app.fill('#txtCName', 'QA_Ag090_{now}');
  await app.press('F10');
  await app.waitText('Successfully');
  await app.sleep(2);
  // Create Item with Company (Agency) = QA_Ag090_
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(2);
  await app.fill('#txtProduct', 'QA_Ag090_Itm_{now}');
  await app.click('#unit');
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.assertVisible('#hsn:focus');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.fill('#taxxCategory', 'GST Sale - 12%');
  await app.sleep(2);
  await app.press('Enter');
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await app.fill('#txtcompName', 'QA_Ag090_{now}');
  await app.sleep(2);
  await app.press('Enter');
  await app.assertValue('#txtcompName', 'QA_Ag090_{now}');
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  // Agency list -> Delete QA_Ag090_
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true });
  await app.waitText('List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Ag090_{now}', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Ag090_{now}"]]');
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Ag090_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_CMAS_090');
  // Refused: the agency is still in the list after a reload of the screen
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true });
  await app.waitText('List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Ag090_{now}', { optional: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Ag090_{now}"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_Ag090_Itm_{now}');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Ag090_Itm_{now}"]]', { optional: true });
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Ag090_Itm_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.hover('#lft-dropdown');
    await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true });
    await app.sleep(1.5);
    await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true });
    await app.waitText('List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_Ag090_{now}', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Ag090_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
