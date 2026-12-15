// TC_GRBI_323: Deleting a scheme used in a saved bill - bill still opens and shows the free line
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft, no steps; spec written from the KB, this spec is now the source)
// Module: masters   Priority: p1   Category: CORE
// Tags: trade:grocery, trade:billing, schemes, list, unverified
// Preconditions:
//   - Data: scheme 'Salt 5+1' used in sale bill S1 (5 + 1 free) -> the test makes its own: scheme QA_Sch323_{now} on
//     QA_Item_GST12 (Basis >=, From 5 PCS, Free Same Item 1) and a saved sale bill of QA_Party_Debtor with qty 5
//   - Settings: Sales Promotions = Yes (put back after the test)
//   - Manual steps: list -> Action > Delete on the scheme -> open bill S1 in modify mode -> Save
//   - Open question: the API delete (isactive 2) skips the usage check, so a used scheme can be soft-deleted; does the Action
//     column hide Delete for applied schemes (isSchemeApplied column, SchemeMasterDAL.cs:422)? No KB source decides it.
// Expected:
//   - Either Delete is not offered for a used scheme, or after delete bill S1 still opens with Qty 5 + Free 1 and saves
//     without error (record which)
// Sources: code KB newmarg-webangular20 master-module/user-tds-ims-loyalty-scheme.md 6.1 (updateStatus: delete sends
//   isactive 2 without usage check); scheme create steps from test-scripts/tests/masters/TC_GRBI_309.spec.ts, TC_CMAS_168.spec.ts
//   (delete button class 'del', Load Scheme); Grocery bill from test-scripts/tests/gst/TC_GST_014.spec.ts; Invoice List edit from
//   test-scripts/tests/sales/TC_038.spec.ts (verified 10-Dec-2026)
import { test, expect } from '../../lib/fixtures';

test('Delete a scheme used in a saved bill → QA GST Grocery: Sales Promotions = Yes → create scheme QA_Sch323 (QA_Item_GST12 5+1) → sale bill qty 5 → Load Scheme → apply → save → Scheme list: Delete on the scheme → open the bill from Invoice List → Qty 5 + Free 1 kept → save without error (or Delete not offered)', { tag: ['@TC_GRBI_323', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'Expected behaviour is an open question in the case (Delete hidden for an applied scheme, or allowed and the bill keeps its free line) and the scheme list Delete / bill Free-column selectors for this flow were never recorded. Decide the expected result with the PO, record once, then remove this line.');
  app.meta({ id: 'TC_GRBI_323', createsData: true });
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
  await app.fill('#txtSchemeName', 'QA_Sch323_{now}');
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
  // ---- Delete the used scheme from the list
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
  await app.screenshot('TC_GRBI_323_list_actions');
  // Delete on the scheme row (record whether it is offered at all)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]//button[contains(@class,"del")]', { optional: true, note: 'Delete offered for a used scheme?' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_GRBI_323_after_delete');
  // ---- Open bill S1 in modify mode from the Invoice List
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="QA_Party_Debtor"]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//button[starts-with(@id,"Grideditbtn")]');
  await expect(app.page.locator('input[formcontrolname="entryNo"]')).toHaveValue(/.+/, { timeout: 30_000 });
  await app.assertValue('input[formcontrolname="entryNo"]', '{ctx.bno}');
  // The bill still has QA_Item_GST12 with qty 5 and the free 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(normalize-space(.),"QA_Item_GST12")]');
  await app.assertVisible('xpath=//div[@row-index][.//div[@col-id="itemLinkID"][contains(normalize-space(.),"QA_Item_GST12")]]//div[@col-id="free" or @col-id="freeQuantity"][contains(normalize-space(.),"1")]');
  await app.screenshot('TC_GRBI_323_bill');
  // Save the modified bill without an error
  await app.pressUntil('F10', 'Mode Of Payment');
  await app.sleep(2);
  await app.press('F10', { target: '#txt-amount-0', insideModal: true });
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.assertNoText('Bad Request');
  await app.press('Escape', { optional: true });
  await app.sleep(3);
  await app.cleanup(async () => {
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
