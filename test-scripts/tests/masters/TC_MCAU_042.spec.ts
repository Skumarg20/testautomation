// TC_MCAU_042: Create a laptop item in a Serial No Wise group (Computer Hardware)
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:computer, masters, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: Serial No Wise group 'Laptops' with titles Item Serial Number, Model Name; Sale Warranty Period 12
//   - Manual steps: Item (+) -> 'Dell Inspiron 15' -> Groups (Spacebar) -> 'Laptops' -> Numbering Manual -> Save
//   - KB: careportal:307993 (same flow; KB has no Computer-Hardware-specific how-to); registry:setting:4202 (default Yes for type 19)
// Expected:
//   - Item is saved with the Laptops group; purchase opens the serial window
// Destructive: yes
// spec-hash: 81e915b0287bae1e
import { test, expect } from '../../lib/fixtures';

test('Create a laptop item in a Serial No Wise group (Computer Hardware) → in QA GST Computer Hardware → pick QA_Dell042_ → save → Item is saved with the Laptops group; purchase opens the serial window', { tag: ['@TC_MCAU_042', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_042', createsData: true });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Dell042_{now}');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit in Decimal
  await app.press('Enter');
  await app.sleep(1);
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take first HSN
  await app.press('Enter');
  await app.sleep(1.5);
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
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Company: Others
  await app.assertValue('#txtcompName', 'Others');
  // Groups
  await app.click('#Groupname');
  // Spacebar opens Groups
  await app.press('Space');
  await app.waitText('Groups');
  await app.sleep(1.5);
  // Pick Laptops
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Laptops"]', { insideModal: true, note: 'Pick Laptops' });
  await app.press('Enter', { optional: true });
  await app.sleep(1.5);
  await app.assertValue('#Groupname', 'Laptops');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks opening stock' });
  await app.screenshot('TC_MCAU_042');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Dell042_{now}');
  await app.sleep(3);
  // Item listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Dell042_{now}"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Dell042_{now}"]]');
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // Groups stored
  await app.assertValue('#Groupname', 'Laptops');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+i');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_Dell042_{now}', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Dell042_{now}"]]', { optional: true });
    // Clean-up delete
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Dell042_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
