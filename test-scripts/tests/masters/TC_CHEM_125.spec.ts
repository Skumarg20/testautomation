// TC_CHEM_125: Save items marked Narcotic, Schedule H and Schedule H1; flags reload on edit
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, narcotic, schedule-h, schedule-h1, masters, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_NARCO_ITEM (narcotic), QA_SCHH_ITEM (Schedule H), QA_SCHH1_ITEM (Schedule H1)
//   - Manual steps: Item > Create each -> set the flag -> Save -> reopen (F3)
//   - KB: table ItemMaster (narcotic smallint, scheduleH smallint, scheduleH1 smallint)
// Expected:
//   - Each item saved; the flag is shown again when the item is edited
// Destructive: yes
// spec-hash: 291547a588af7ac2
import { test, expect } from '../../lib/fixtures';

test('Save items marked Narcotic, Schedule H and Schedule H1; flags reload on edit → in QA Chemist → pick QA_NARCO_125_ → save → Each item saved; the flag is shown again when the item is edited', { tag: ['@TC_CHEM_125', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_125', createsData: true });
  await app.useCompany('QA Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_NARCO_125_{now}');
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('#taxxCategory');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // Narcotic = Yes
  await app.select('xpath=//label[contains(normalize-space(),"Narcotic")]/following::select[1]', 'Yes');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks about opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks about opening stock' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_SCHH_125_{now}');
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('#taxxCategory');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // Schedule Drug = Schedule H
  await app.select('xpath=//label[contains(normalize-space(),"Schedule")]/following::select[1]', 'Schedule H');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks about opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks about opening stock' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_SCHH1_125_{now}');
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('#taxxCategory');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // Schedule Drug = Schedule H1
  await app.select('xpath=//label[contains(normalize-space(),"Schedule")]/following::select[1]', 'Schedule H1');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks about opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks about opening stock' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_NARCO_125_{now}');
  await app.sleep(3);
  // Focus the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_NARCO_125_{now}"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_NARCO_125_{now}');
  // Flag reloads on edit
  await app.assertValue('xpath=//label[contains(normalize-space(),"Narcotic")]/following::select[1]', 'Yes');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_SCHH_125_{now}');
  await app.sleep(3);
  // Focus the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_SCHH_125_{now}"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_SCHH_125_{now}');
  // Flag reloads on edit
  await app.assertValue('xpath=//label[contains(normalize-space(),"Schedule")]/following::select[1]', 'Schedule H');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_SCHH1_125_{now}');
  await app.sleep(3);
  // Focus the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_SCHH1_125_{now}"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_SCHH1_125_{now}');
  // Flag reloads on edit
  await app.assertValue('xpath=//label[contains(normalize-space(),"Schedule")]/following::select[1]', 'Schedule H1');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.screenshot('TC_CHEM_125');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
