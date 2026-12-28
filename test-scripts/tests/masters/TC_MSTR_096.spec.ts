// TC_MSTR_096: Create an item: Master > Inventory Master > Item > Create/F2; Product name, Packing, Unit 1st, Unit in Decimal, HSN/SAC, Tax Category
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md IM-01 (KB careportal_enriched_v5.csv#7e11d1c2, #89501edb)
//   - Group: Item master (supporting master data)
// Expected:
//   - Item saved and appears in the Item List (Description, Packing, Company, Stock, Unit, Sale Rate). Mandatory fields have an asterisk; exact set UNVERIFIED
// Destructive: yes
// spec-hash: d2f4568a54450abd
import { test, expect } from '../../lib/fixtures';

test('Create Item With Mandatory Fields → QA GST Grocery → Create/F2 → Mandatory Fields Marked * → QA_Item_Create96, 1x10, PCS, HSN 3004, GST Sale - 5%, Others → Save → Listed In Item List', { tag: ['@TC_MSTR_096', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_096', verifiedOn: '2026-11-18', createsData: true });
  // a NEW name per run: QA_Item_Create96 is in QA GST Grocery since the run of 18-Nov-2026, and on 24-Dec the Product box
  // kept the focus (the name is taken), '1x10' went into it and Save gave no 'add item Opening' question
  const item = `QA_Item_Create96_${String(Date.now()).slice(-6)}`;
  await app.useCompany('QA GST Grocery');
  // Master > Inventory Master > Item (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // live 25-Dec-2026 (rerun 2, fail_step_7 screenshot): F2 pressed 0.1 s after the list title showed left the Item List
  // on the screen (no Create Item form); the list is given time to load, and F2 is pressed again when the form is not up
  await app.sleep(3);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  if (!(await app.page.locator('#txtProduct:visible').count())) {
    await app.press('F2', { note: 'Create/F2 again (the Create Item form did not open)' });
    await app.sleep(4);
  }
  // Product marked with *
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Product")][contains(.,"*")] | //*[normalize-space(text())="Product"]/following-sibling::*[contains(.,"*")] | //*[contains(normalize-space(),"Product *") or contains(normalize-space(),"Product*")]');
  // Unit 1st marked with *
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Unit 1st")][contains(.,"*")] | //*[normalize-space(text())="Unit 1st"]/following-sibling::*[contains(.,"*")] | //*[contains(normalize-space(),"Unit 1st *") or contains(normalize-space(),"Unit 1st*")]');
  // HSN/SAC marked with *
  await app.assertVisible('xpath=//label[contains(normalize-space(),"HSN/SAC")][contains(.,"*")] | //*[normalize-space(text())="HSN/SAC"]/following-sibling::*[contains(.,"*")] | //*[contains(normalize-space(),"HSN/SAC *") or contains(normalize-space(),"HSN/SAC*")]');
  // Tax Category marked with *
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Tax Category")][contains(.,"*")] | //*[normalize-space(text())="Tax Category"]/following-sibling::*[contains(.,"*")] | //*[contains(normalize-space(),"Tax Category *") or contains(normalize-space(),"Tax Category*")]');
  // Company marked with *
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Company")][contains(.,"*")] | //*[normalize-space(text())="Company"]/following-sibling::*[contains(.,"*")] | //*[contains(normalize-space(),"Company *") or contains(normalize-space(),"Company*")]');
  // Product
  await app.fill('#txtProduct', item);
  // Packing
  await app.fill('#txtPacking', '1x10');
  await app.click('#unit');
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  // Pick PCS
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="PCS"]', { note: 'Pick PCS' });
  await app.click('#hsn');
  await app.press('3');
  await app.press('0');
  await app.press('0');
  await app.press('4');
  await app.sleep(2.5);
  // Pick HSN 3004
  await app.click('xpath=(//*[@role="listbox"]//*[@role="option"])[1]', { note: 'Pick HSN 3004' });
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
  await app.press('5');
  await app.press('%');
  await app.sleep(2.5);
  // Pick GST Sale - 5%
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="GST Sale - 5%"]', { note: 'Pick GST Sale - 5%' });
  await app.click('#txtcompName');
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.press('e');
  await app.press('r');
  await app.press('s');
  await app.sleep(2.5);
  // Company Others
  await app.press('Enter');
  await app.sleep(2);
  // F10 Save
  await app.click('#btnSave');
  await app.waitText('Do you want to add item Opening');
  // No opening
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', item);
  await app.sleep(2.5);
  // New item in the Item List
  await app.assertVisible(`xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="${item}"]`);
  await app.assertText('Description');
  await app.assertText('Packing');
  await app.assertText('Company');
  await app.assertText('Stock');
  await app.assertText('Unit');
  await app.assertText('Sale Rate');
  await app.screenshot('TC_MSTR_096');
});
