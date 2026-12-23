// TC_MSTR_035: Billing prohibited = No/Yes on an item   (P2; scenario IM-19b)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run), which used the shared QA_Item_Hidden in QA Garment.
// Test data the script makes itself: a NEW item QA_Proh_MSTR035_<time> (M.R.P 100, Sale Rate 50 so it can be billed)
// and a NEW Bill-By-Bill debtor QA_Party_MSTR035_<time> (the sheet's QA_Party_Debtor; created in Select Party of the
// first bill, lib/outstandingSteps createParty). No bill is saved (the sheet: "Esc out of the bill without saving").
// QUESTION: the sheet marks the label UNVERIFIED ("Billing Prohibited" / "Prohibited") and where the "other info part"
// is. The box is found by its label (the select after the text "Prohibited" or "Billing Prohibited"); when it is not
// on the first part of the form, the "Other Info" / "Advance Info" part is opened first.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the item (deleted at the end: it has no transactions) and the party (it stays).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

// ---- Item master steps, local to this spec (lib/ has no item-master helper). Selectors and keys are the ones of the
// specs that passed live: masters/TC_MSTR_002 + TC_MSTR_005 (Create Item: Unit / HSN/SAC / Tax Category typed and
// picked from the suggestion list, Company through 'Select Agency', F10, opening question), TC_MSTR_012 (row + F3 =
// 'Modify Item', #btnSave = F10 Update) and TC_CMAS_063 (row Delete button, confirmation, #btnYes).
const SEARCH = 'input[placeholder="Search here.."]';
/** XPath string literal of any text (also one with both kinds of quotes). */
const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : !s.includes("'") ? `'${s}'`
  : `concat(${s.split('"').map((p) => `"${p}"`).join(`,'"',`)})`);
const rowX = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()=${xq(name)}]]`;
const num = (s: string | null | undefined): number => os.num(s);

/** Master > Inventory Master > Item (its key Alt+I): the 'Item List'; `search` is typed key by key in its Search box. */
async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search} (typed key by key)` });
    await app.sleep(3);
  }
}

/** Rows of the open Item List whose Product is exactly `name` (spaces at the ends ignored, as normalize-space does). */
async function rowCount(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${rowX(name)}`).count();
}

/** Texts of the column headed `header` (a regex source, e.g. '^Sale Rate$') in the rows whose Product is `name`. */
async function listCells(app: App, name: string, header: string): Promise<string[]> {
  return app.page.evaluate(([n, h]) => {
    const re = new RegExp(h, 'i');
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    if (!head) return [];
    const id = head.getAttribute('col-id');
    const idx = [...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
      .filter((c) => ((c as HTMLElement).innerText || '').trim() === n.trim())
      .map((c) => c.closest('[role=row]')?.getAttribute('row-index'));
    return [...new Set(idx)].map((i) => {
      const c = [...document.querySelectorAll(`[role=row][row-index="${i}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined;
      return c ? (c.innerText || '').trim() : '';
    });
  }, [name, header] as [string, string]);
}

/** F2 / Create on the Item List: the 'Create Item' window. */
async function createForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Type `typed` in a lookup box and take the suggestion `option` (never Esc: Esc closes the whole form). */
async function pick(app: App, box: string, typed: string, option: string): Promise<void> {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()=${xq(option)}]`, { note: `Pick ${option}` });
  await app.sleep(1);
}

async function unitPcs(app: App): Promise<void> {
  await pick(app, '#unit', 'PCS', 'PCS');
  await app.assertValue('#unit', 'PCS');
}

async function hsn(app: App): Promise<void> {
  await pick(app, '#hsn', '12345678', '12345678');
  const v = await app.readValue('#hsn', 'hsn');
  if (!app.failed) expect(v, 'HSN/SAC is 12345678').toMatch(/^12345678\b/);
}

async function taxCategory(app: App): Promise<void> {
  await pick(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
}

/** Company box: type the name; in 'Select Agency' click its row. */
async function company(app: App, name = 'Others'): Promise<void> {
  await app.click('#txtcompName');
  await app.fill('#txtcompName', name, { note: `Company ${name}` });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(name)}]`, { insideModal: true, note: `Row ${name}` });
  await app.sleep(2);
  await app.assertValue('#txtcompName', name);
}

/** Product, then the mandatory masters: Unit PCS (unless unit = false), HSN/SAC 12345678, GST Sale - 12%, Company Others. */
async function mandatory(app: App, product: string, unit = true): Promise<void> {
  await app.fill('#txtProduct', product, { note: `Product ${product}` });
  if (unit) await unitPcs(app);
  await hsn(app);
  await taxCategory(app);
  await company(app);
}

/** F10 Save -> toast 'Record saved successfully' and the alert 'Do you want to add item Opening' -> No. */
async function saveNoOpening(app: App): Promise<void> {
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening');
  await app.assertText('Record saved successfully');
  await app.click('#btnNo', { insideModal: true, note: 'Opening: No' });
  await app.sleep(2);
}

/** Item List -> search `name` -> click its row (highlighted) -> F3: 'Modify Item' of `name`. */
async function openModify(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${rowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.press('F3', { note: 'F3 Edit' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/** In the open Item List: select the row of `name`, its Delete button, 'Are you sure ...' -> Yes. */
async function deleteRow(app: App, name: string): Promise<void> {
  await app.click(`xpath=${rowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

/** Clean-up: delete every listed row of `name` (an item with stock or transactions stays: the app refuses). */
async function removeItem(app: App, name: string): Promise<void> {
  await itemList(app, name);
  for (let i = 0; i < 3 && (await rowCount(app, name)); i++) await deleteRow(app, name);
}

/** Number of toasts the page recorded so far; toastsSince gives the texts of the later ones. */
async function toastMark(app: App): Promise<number> {
  return (await getToasts(app.page)).length;
}
async function toastsSince(app: App, mark: number): Promise<string> {
  return (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
}
/** Text of the open windows (alerts / confirmations). */
async function windowsText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | '));
}

const PROHIBITED = 'xpath=(//*[normalize-space(text())="Prohibited" or normalize-space(text())="Billing Prohibited" or normalize-space(text())="Prohibited?"]/following::select[1])[1]';

/** The "other info part" of Create / Modify Item, when the Prohibited box is not shown yet. */
async function otherInfo(app: App): Promise<void> {
  if (await app.page.locator(PROHIBITED).first().isVisible().catch(() => false)) return;
  await app.click('xpath=(//*[self::a or self::button or self::li or self::span][normalize-space()="Other Info" or normalize-space()="Advance Info" or normalize-space()="Advance Information" or normalize-space()="Other Information"])[1]', { note: 'Open the other info part' });
  await app.sleep(1.5);
}

/** Sale > Bill for the party; in the item column type `item` and try to add it with Qty 1. */
async function tryBill(app: App, item: string, party: string, create: boolean): Promise<{ offered: boolean; added: boolean; said: string }> {
  await os.newSaleBill(app);
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  const mark = await toastMark(app);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Item column: ${item}` });
  await app.sleep(3);
  const row = `xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(item)}]`;
  const offered = (await app.page.locator(row).count()) > 0;
  if (offered) {
    await app.click(row, { insideModal: true, note: `Row ${item}` });
    await app.press('Enter', { note: `Take ${item}` });
    await app.sleep(3);
    if (await app.page.locator('#txt-quantity-0:visible').count()) {
      await app.press('Control+a', { target: '#txt-quantity-0' });
      await app.fill('#txt-quantity-0', 1, { note: 'Qty 1' });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.sleep(1.5);
    }
  }
  const added = (await app.page.locator(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,${xq(item)})]`).count()) > 0;
  const said = `${await toastsSince(app, mark)} ${await windowsText(app)}`.trim();
  await app.note(`Bill with ${item}: offered ${offered}, added ${added}; app said: ${said || '(nothing)'}`);
  return { offered, added, said };
}

test('Billing prohibited = No/Yes on an item', { tag: ['@TC_MSTR_035', '@p2', '@masters', '@item-master', '@sale'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_035', createsData: true });
  const item = os.freshName('QA_Proh_MSTR035');
  const party = os.freshName('QA_Party_MSTR035');

  try {
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await createForm(app);
    await app.assertValue('#txtProduct', '');
  });
  await test.step('3-7. In Product type QA-<ddmm>-Proh; Unit PCS, HSN/SAC 12345678, Tax Category GST Sale - 12%, Company Others', async () => {
    await mandatory(app, item);
    await app.fill('#txtmrp', 100, { note: 'M.R.P 100' });
    await app.fill('#txtratea', 50, { note: 'Sale Rate 50' });
  });
  await test.step('8. In the other info part set "Prohibited" = Yes', async () => {
    await otherInfo(app);
    await app.select(PROHIBITED, 'Yes', { note: 'Prohibited = Yes' });
    await app.assertValue(PROHIBITED, 'Yes');
  });
  await test.step('9-10. Press F10 (or click "Save"); when the alert "Do you want to add item Opening" appears, click "No"', async () => {
    await saveNoOpening(app);
  });
  await test.step('Expected: F3 on the item shows the saved Prohibited value (Yes)', async () => {
    await openModify(app, item);
    await otherInfo(app);
    await app.assertValue(PROHIBITED, 'Yes', { note: 'saved Prohibited = Yes' });
    await os.home(app);
  });
  await test.step('11-12. Open Sale > Bill and pick party QA_Party_Debtor; in the item column type QA-<ddmm>-Proh and try to add it with Qty 1', async () => {
    const r = await tryBill(app, item, party, true);
    await app.screenshot('TC_MSTR_035_yes');
    if (!app.failed) {
      // With Prohibited = Yes the item cannot be billed (not offered, or refused with a message)
      expect(r.added, 'the prohibited item is not on the bill').toBe(false);
      if (r.offered) expect(r.said, 'offered but refused: with a message').not.toBe('');
    }
  });
  await test.step('13. Esc out of the bill without saving; edit the item (F3), set Prohibited = No, F10, and repeat the bill step', async () => {
    await os.home(app);
    await openModify(app, item);
    await otherInfo(app);
    await app.select(PROHIBITED, 'No', { note: 'Prohibited = No' });
    await app.press('F10', { note: 'F10 Update' });
    await app.sleep(2);
    await app.assertText('Record updated successfully');
    await openModify(app, item);
    await otherInfo(app);
    await app.assertValue(PROHIBITED, 'No', { note: 'saved Prohibited = No' });
    await os.home(app);
    const r = await tryBill(app, item, party, false);
    await app.screenshot('TC_MSTR_035_no');
    if (!app.failed) {
      // With Prohibited = No it is added to the bill normally
      expect(r.offered, 'the item is offered in Select Item').toBe(true);
      expect(r.added, 'the item is added on line 1').toBe(true);
    }
    await os.home(app);   // leaves the bill without saving
  });

  } finally {
  await app.cleanup(async () => {
    await removeItem(app, item);
    await os.home(app);
  });
  }
});
