// TC_GRBI_161: 'First Wait in Unit' = Unit1 / Unit2 decides which unit cell the cursor waits on
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, multiunit, settings, keyboard, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Multi unit on, 2 units; First Wait in Unit (4001) = 0 Unit1, then 1 Unit2
//   - Manual steps: Sale > Bill -> select multi unit item -> Enter
//   - KB: registry 4001 (6 0-Unit1, 1-unit2; default ^^^^^^0 all business types); Profiler.cs:1922-1954 (BT 3 seeded ^^^^^^0); lookup 1290 FirstWaitInUnit; careportal:303430; careportal:303144; live crawl Billing_General_Testing (First Wait in Unit = Unit 1)
//   - Answered from KB: Control Room > Multi Unit > Configure > 'First wait in Unit' = 'Unit 2' makes the cursor wait first on Unit 2 (careportal:303430); the option decides where the cursor is placed first and in which unit (careportal:303144); the live Billing company shows the labels 'Unit 1' (default) / 'Unit 2'.
// Expected:
//   - With 0 the cursor stops on the unit-1 quantity cell; with 1 on the unit-2 cell
// Destructive: yes
// spec-hash: 6ad80ae8b971fe87
import { test, expect } from '../../lib/fixtures';

test('\'First Wait in Unit\' = Unit1 / Unit2 decides which unit cell the cursor waits on → in QA Grocery → With 0 the cursor stops on the unit-1 quantity cell; with 1 on the un…', { tag: ['@TC_GRBI_161', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_161', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['First Wait in Unit = 0 Unit1'] });
  // Precondition: First Wait in Unit = 0 Unit1
  await app.ensureSetting('First Wait in Unit = 0 Unit1', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.setSetting('First Wait in Unit = Unit 1');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Unique QA_ITEM_<stamp> (PCS/BOX item for case 161)
  await app.fill('#txtProduct', '{{item_name}}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
  // Unit 1st = BOX
  await app.fill('#unit', 'BOX');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#secUnit');
  // Unit-2 = PCS
  await app.fill('#secUnit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  // Conversion 12
  await app.fill('#txtunitConversion', '12');
  await app.assertValue('#txtunitConversion', '12');
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.click('#txtcompName');
  await app.press('Q');
  await app.sleep(2);
  await app.waitText('Select Agency');
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true });
  await app.sleep(1);
  await app.fill('#txtmrp', '120');
  await app.fill('#txtratea', '120');
  // Save item
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close a party / unsaved-bills popup if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Q');
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="{ctx.item}"]', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // M.R.P cell
  await app.assertVisible('#txt-batchLinkID-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('2');
  await app.press('0');
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(2);
  // Unit 1: cursor waits on the Unit-1 qty cell
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1.5);
  // Close without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('First Wait in Unit = Unit 2');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close a party / unsaved-bills popup if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Q');
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="{ctx.item}"]', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // M.R.P cell
  await app.assertVisible('#txt-batchLinkID-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('2');
  await app.press('0');
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(2);
  // Unit 2: cursor waits on the Unit-2 qty cell
  await app.assertVisible('#txt-unitFromEnteredValue-0:focus');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1.5);
  // Close without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.screenshot('TC_GRBI_161');
});
