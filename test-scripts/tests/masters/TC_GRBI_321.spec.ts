// TC_GRBI_321: Deactivating a scheme already used in a sale bill keeps it as Inactive
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft, no steps; spec written from the KB, this spec is now the source)
// Module: masters   Priority: p1   Category: CORE
// Tags: trade:grocery, trade:billing, schemes, list
// Preconditions:
//   - Data: scheme 'Salt 5+1' applied in at least one saved sale bill -> the test makes its own: scheme QA_Sch321_{now}
//     on QA_Item_GST12 (Basis >=, From 5 PCS, Free Same Item 1) and a saved sale bill of QA_Party_Debtor with qty 5
//   - Settings: Sales Promotions = Yes (Master > Sales Promotions and Load Scheme need it; put back after the test)
//   - Manual steps: list -> Action > Deactivate on the scheme -> set Status filter to Inactive
//   - KB: KBM 6.1 updateStatus :292-310 and SchemeMasterDAL.UpdateStatus :588-648 (counts SaleChallanBillDetail.schemedetaillinkid;
//     used scheme is only deactivated, an unused one is soft-deleted); changeStatusList: statusValue "2" -> rows with status "DeActive"
// Expected:
//   - The scheme is shown under the Inactive status filter and is not deleted
//   - The scheme is no longer applied in a new sale bill
// Sources: code KB newmarg-webangular20 master-module/user-tds-ims-loyalty-scheme.md 6.1 and
//   schememanagement.component.ts changeStatusList (statusValue 1 Active / 2 DeActive); scheme create steps copied from
//   test-scripts/tests/masters/TC_GRBI_309.spec.ts, TC_CMAS_168.spec.ts (Load Scheme / GridApplybtn / 'Scheme Free Item Applied!');
//   Grocery sale bill + save from test-scripts/tests/gst/TC_GST_014.spec.ts (verified 18-Nov-2026 in QA GST Grocery)
import { test, expect } from '../../lib/fixtures';

test('Deactivate a scheme used in a saved bill → QA GST Grocery: Sales Promotions = Yes → create scheme QA_Sch321 (QA_Item_GST12 5+1) → sale bill qty 5 → Load Scheme → apply → save → Scheme list: Action > Deactivate → Status filter Inactive → scheme listed (not deleted) → new bill: Load Scheme does not offer it', { tag: ['@TC_GRBI_321', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'The scheme list Action control (Deactivate) and the Status filter select were never recorded: their selectors below are built from the code KB (statusValue, changeStatusList), not from the live DOM. Record them once, then remove this line.');
  app.meta({ id: 'TC_GRBI_321', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Master > Sales Promotions and Load Scheme need this (put back after the test)
  await app.ensureSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Master > Sales Promotions
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // Create/F2: new scheme
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', 'QA_Sch321_{now}');
  await app.readValue('#txtSchemeName', 'sch');
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
  // Applicability: today .. today+30, all day, all days
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.assertVisible('#txt-fromdate-0');
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.fill('#txt-todate-0', '{today+30}', { insideModal: true });
  await app.press('Enter');
  // From Time / To Time kept
  await app.press('Enter');
  await app.press('Enter');
  await app.select('#drp-days-0', 'All');
  await app.press('Enter');
  await app.click('xpath=//button[normalize-space()="Go to Grid"]');
  await app.waitText('Scheme Item-Wise');
  // Tick QA_Item_GST12
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_GST12"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(1);
  // Basis >= 5 PCS, Free Same Item 1
  await app.select('#drp-basis-0', '>=');
  await app.press('Enter');
  await app.press('Control+a');
  await app.fill('#txt-fromquantity-0', '5', { insideModal: true });
  await app.press('Enter');
  await app.press('Enter', { optional: true });
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  await app.select('#drp-offertype-0', 'Free Same Item');
  await app.press('Enter');
  await app.press('Control+a');
  await app.fill('#txt-freequantity-0', '1', { insideModal: true });
  await app.press('Enter');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  // Save the scheme
  await app.press('F10');
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]][contains(.,"Active")]');
  // ---- Sale bill that uses the scheme
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+N');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  for (const k of ['Q', 'A', '_', 'I', 't', 'e', 'm', '_', 'G', 'S', 'T', '1', '2']) await app.press(k);
  await app.sleep(1.5);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 5 (the scheme's From quantity)
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // Load Scheme -> apply this scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.waitText('Scheme Free Item Applied!');
  await app.sleep(2);
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // Save: F10 through Mobile No. / Bill Discount to Mode Of Payment, F10 = SAVE
  await app.pressUntil('F10', 'Mode Of Payment');
  await app.sleep(2);
  await app.press('F10', { target: '#txt-amount-0', insideModal: true });
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.press('Escape', { optional: true });
  await app.sleep(3);
  // ---- Deactivate the used scheme
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // Action on the scheme's row -> Deactivate (control not recorded)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]//div[@col-id="action" or @col-id="Action"]//*[self::button or self::span or self::a][1]', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//*[self::a or self::button or self::li or self::span][normalize-space()="Deactivate" or normalize-space()="DeActivate"]');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // A used scheme is only deactivated: no 'Record deleted successfully.' (that text is shown when an unused scheme is deleted)
  await app.assertNoText('Record deleted successfully');
  // Status filter = Inactive (statusValue "2" -> rows with status DeActive)
  await app.select('xpath=//select[option[@value="2"]][not(ancestor::div[@role="row"])]', '2');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]');
  await app.screenshot('TC_GRBI_321_inactive');
  // ---- New bill: the inactive scheme is not offered
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+N');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(4);
  for (const k of ['Q', 'A', '_', 'I', 't', 'e', 'm', '_', 'G', 'S', 'T', '1', '2']) await app.press(k);
  await app.sleep(1.5);
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.sleep(3);
  // The deactivated scheme is not in Applicable Scheme
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]');
  await app.screenshot('TC_GRBI_321_newbill');
  await app.cleanup(async () => {
    // Leave the new bill unsaved
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
