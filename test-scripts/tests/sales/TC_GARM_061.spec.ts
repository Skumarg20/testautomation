// TC_GARM_061: MRP and rate source when variants have different MRP: item-wise MRP vs variant MRP
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, rate, unverified, passed
// Preconditions:
//   - Data: QA_Shirt item master MRP 400; variant S/Black MRP 350, M/Red MRP 399
//   - Manual steps: sell S/Black x1
//   - Open question: MBC-15371 says 'MRP consistently picked item-wise, rate parameter-wise'; jira:MBC-16201 'add MRP and sale rate as rate showing' is Fail. Which MRP does the line and the printed bill show? Re-check 2026-11-17: still contradictory - jira:MBC-15371 (Done) asks for item-wise MRP, while jira:MBC-14380 / MBC-15347 (Done) raised that same item-wise MRP pick as the customer problem
//   - KB: jira:MBC-15371, jira:MBC-16201, PWI_Phase1_v1.5.docx#3.1 (variant rows carry their own MRP)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - Line MRP is the variant's MRP (Black/S 350, not the item-master 400) and the rate is the variant's sale rate (300)
// spec-hash: 49cb69d3a42657d3
import { test, expect } from '../../lib/fixtures';

test('MRP and rate source when variants have different MRP: item-wise MRP vs variant… → in QA Garment → open Sale Bill → save → Line MRP is the variant\'s MRP (Black/S 350, not the item-master 400)…', { tag: ['@TC_GARM_061', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_061', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Variant Black
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Black' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor in the Qty cell of the qty window
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 1.00 rate 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]');
  // amount 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"300.00")]]');
  // Select the line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Select the line' });
  await app.sleep(1.5);
  // Parameter Info: variant MRP 350
  await app.assertVisible('xpath=//side-screen[.//p[normalize-space()="Black"]][.//p[contains(.,"MRP")]][.//p[normalize-space()="350"]]', { note: 'Parameter Info: variant MRP 350' });
  // not the item-master MRP 400
  await app.assertNotVisible('xpath=//side-screen//p[normalize-space()="400"]');
  await app.screenshot('TC_GARM_061');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
