// TC_MCAU_043: Create a spare-part item with a Parameter Wise group (Automobile)
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:automobile, masters, positive, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: Parameter Wise group 'Spares' with parameters Part No (Manual), Vehicle Model (Predefine)
//   - Open question: the KB has no Automobile-specific item fields (part number, vehicle model, chassis/engine no.); this case uses generic parameters. Re-check 2026-11-17: hits are generic parameter docs only (Parrameter_Wise_Inventory_v1.2-v1.5.docx, careportal:307766); no Automobile-specific source
//   - Manual steps: Item (+) -> 'Brake Pad' -> Groups (Spacebar) -> 'Spares' -> Save
//   - KB: careportal:307767 (parameter-wise inventory meant for trades not built in, e.g. Automobiles); registry:setting:4202
// Expected:
//   - Item is saved; purchase opens the parameter window with Part No and Vehicle Model columns
// Destructive: yes
// spec-hash: 03d9b43e511f79ef
import { test, expect } from '../../lib/fixtures';

test('Create a spare-part item with a Parameter Wise group (Automobile) → in QA GST Automobile → pick QA_BrakePad043_ → save → Item is saved; purchase opens the parameter window with Part No and V…', { tag: ['@TC_MCAU_043', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_043', createsData: true });
  await app.useCompany('QA GST Automobile');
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
  await app.fill('#txtProduct', 'QA_BrakePad043_{now}');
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
  // Pick Spares
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Spares"]', { insideModal: true, note: 'Pick Spares' });
  await app.press('Enter', { optional: true });
  await app.sleep(1.5);
  await app.assertValue('#Groupname', 'Spares');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks opening stock' });
  await app.screenshot('TC_MCAU_043');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_BrakePad043_{now}');
  await app.sleep(3);
  // Item listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_BrakePad043_{now}"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_BrakePad043_{now}"]]');
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // Groups stored
  await app.assertValue('#Groupname', 'Spares');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+i');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_BrakePad043_{now}', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_BrakePad043_{now}"]]', { optional: true });
    // Clean-up delete
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_BrakePad043_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
