// TC_SALE_353: Save As Draft (#btnDraft88) then Sale > Draft
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-23 (UNVERIFIED)
// Expected:
//   - Draft listed, not in GSTR-1
// spec-hash: bf1aac2617f345a8
import { test, expect } from '../../lib/fixtures';

test('Save As Draft (#btnDraft88) then Sale > Draft → in QA GST Garment → Draft listed, not in GSTR-1', { tag: ['@TC_SALE_353', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_353', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Garment', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // GSTR-1 B2C(Small) Vouchers before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="Vouchers"]', 'v');
  // GSTR-1 B2C(Small) TaxableValue before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"]', 'tx');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Click the first Barcode cell (closes the item list if it opened by itself)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Enter on the empty Barcode cell opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Type QA_Item_GST12 in the item search
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  // Free qty: none
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.sleep(1);
  // 3 x 100 + 12% = 336.00 (amount unique to this case)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"336.00")]');
  // Save As Draft
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]', { insideModal: true });
  await app.sleep(3);
  // Draft kept: a fresh bill opens with its party list
  await app.waitText('Select Party', { note: 'Draft kept: a fresh bill opens with its party list' });
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Draft
  await app.fill('input[placeholder="Type to search"]', 'Draft', { insideModal: true });
  await app.sleep(2);
  // Open Sale / Draft
  await app.click('xpath=//p[normalize-space()="Sale / Draft"]', { insideModal: true });
  await app.waitText('Drafts');
  await app.sleep(4);
  // Sale > Draft lists the draft (QA_Party_Debtor, 336.00)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyname"][normalize-space()="QA_Party_Debtor"]][.//div[@col-id="amount"][contains(normalize-space(.),"336.00")]]');
  await app.screenshot('TC_SALE_353');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // GSTR-1 B2C(Small) vouchers unchanged: a draft is not in GSTR-1
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="Vouchers"][normalize-space()="{ctx.v}"]');
  // Taxable unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.tx}"]');
  await app.screenshot('TC_SALE_353_gstr1');
});
