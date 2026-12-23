// TC_CSAL_128: Save As Draft keeps the bill in Sale > Draft and Edit -> Save turns it into a real bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, draft, app_defect
// Preconditions:
//   - Settings: Control Room > Sale Bill Draft Required = Yes
//   - Manual steps: Sale > Bill -> party -> items -> Save As Draft -> Sale > Draft -> Edit -> Save
//   - KB: careportal:308708; vimeo:1230153274 (sale drafts listed under Sale > Draft)
//   - There is no Control Room setting 'Sale Bill Draft Required' in QA Billing General; the Save as draft button is on the bill by default
//   - Data: the steps save a draft for QA_Pg_15 (QA_Item_GST12 7 x 100 = 700) and turn it into a bill
// Expected:
//   - Draft appears in Sale > Draft with party, bill date, amount
//   - After Save the bill is in the Sale Bill list and the draft is removed
// Known issue: yes
// Destructive: yes
// spec-hash: 935e87baf6c35015
import { test, expect } from '../../lib/fixtures';

test('Save As Draft keeps the bill in Sale > Draft and Edit -> Save turns it into a real bill', { tag: ['@TC_CSAL_128', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_128', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Sale Bill Draft Required = Yes'] });
  // Precondition: Sale Bill Draft Required = Yes
  await app.ensureSetting('Sale Bill Draft Required = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_15', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_15
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_15"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_15');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('7', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '7');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 700.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"700.00")]');
  // Save As Draft
  await app.click('xpath=//*[text()="Save as draft"]');
  // App reports the draft saved
  await app.waitText('Bill Saved In Draft');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Side menu icon Purchase (Sale group remembers open/closed)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1.5);
  // Sale > Draft
  await app.click('xpath=//a[@title="Draft" and starts-with(@id,"menu-2-")]');
  await app.sleep(6);
  await app.waitText('Drafts');
  await app.sleep(4);
  await app.screenshot('TC_CSAL_128');
  // Draft listed in Sale > Draft with party and amount (careportal:308708)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyname" and normalize-space()="QA_Pg_15"]][.//div[@col-id="amount" and contains(.,"700.00")]]');
  // Edit the draft
  await app.click('xpath=//div[@role="row"][.//div[@col-id="partyname" and normalize-space()="QA_Pg_15"]][.//div[@col-id="amount" and contains(.,"700.00")]]//div[@col-id="status_name"]//*[contains(@class,"edit") or @title="Edit"]');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Side menu icon Purchase (Sale group remembers open/closed)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1.5);
  // Sale > Draft
  await app.click('xpath=//a[@title="Draft" and starts-with(@id,"menu-2-")]');
  await app.sleep(6);
  await app.waitText('Drafts');
  await app.sleep(4);
  // Draft removed after saving it as a bill
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyname" and normalize-space()="QA_Pg_15"]][.//div[@col-id="amount" and contains(.,"700.00")]]');
  // Sale bill list
  await app.press('Alt+M');
  await app.sleep(5);
  // Bill of QA_Pg_15 for 700.00 in the Sale Bill list
  await app.assertVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(),"QA_Pg_15")]][.//div[contains(.,"700.00")]]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
