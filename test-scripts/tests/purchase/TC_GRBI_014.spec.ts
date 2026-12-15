// TC_GRBI_014: Purchase M.R.P accepts 9999999.99 and rejects more (max length 10, numeric with decimal)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, mrp, boundary, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> select party and item -> type 9999999.99 in M.R.P, then try 10000000.00 and 'abc'
//   - KB: Purchase_Bill_1.0.0.xls#1 Field Structure (MRP ND, length 10, mandatory Y, Max Value allowed 9999999.99); Kirana.docx#1
//   - Open question: what does the screen do with a value above the maximum (trims, blocks, message text)? Re-check 2026-11-17: no KB source found (careportal:296722 only covers Decimal for M.R.P.).
// Expected:
//   - 9999999.99 is accepted; a larger value and letters are not accepted
// Destructive: yes
// spec-hash: 166c80834c21e83b
import { test, expect } from '../../lib/fixtures';

test('Purchase M.R.P accepts 9999999.99 and rejects more (max length 10, numeric with… → in QA GST Grocery → 99 is accepted; a larger value and letters are not accepted', { tag: ['@TC_GRBI_014', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_014', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier_Reg selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-G14');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Type QA_Item_GST12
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
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on M.R.P
  await app.assertVisible('#txt-mrp-0:focus');
  await app.press('Control+a', { target: '#txt-mrp-0' });
  // M.R.P 9999999.99
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('.');
  await app.press('9');
  await app.press('9');
  await app.sleep(0.5);
  // 10 chars accepted
  await app.assertValue('#txt-mrp-0', '9999999.99');
  await app.press('Control+a', { target: '#txt-mrp-0' });
  // M.R.P 10000000.00 (11 chars)
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('.');
  await app.press('0');
  await app.press('0');
  await app.sleep(0.5);
  // Max length 10: the 11th character is not kept
  await app.assertValue('#txt-mrp-0', '10000000.0');
  await app.press('Control+a', { target: '#txt-mrp-0' });
  // Letters
  await app.press('a');
  await app.press('b');
  await app.press('c');
  await app.sleep(0.5);
  // Letters not typed (numeric only)
  await app.assertValue('#txt-mrp-0', '');
  await app.screenshot('TC_GRBI_014');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
