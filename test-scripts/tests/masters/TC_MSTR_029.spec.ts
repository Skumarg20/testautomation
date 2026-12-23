// TC_MSTR_029: M.R.P / rates: zero, negative, very large, more than 2 decimals   (P2; scenario IM-15d)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run): QA_Zero_MSTR029_<time> (M.R.P 0, Sale Rate 0, saved),
// QA_Neg_MSTR029_<time> (M.R.P -10: saved only if the app lets it), QA_Big_MSTR029_<time> (Sale Rate 99999999.99,
// saved when the app accepts it), QA_Dec_MSTR029_<time> (Sale Rate 12.3456: only the shown value is read, not saved).
// The sheet's alternatives are asserted as the sheet gives them: a negative rate is blocked at typing OR the save is
// refused with a message; a very large value is saved exactly OR refused with a message.
// QUESTION: expected 4 rounds to the company's decimals by Control Room "Decimal for M.R.P." (default 2), but the sheet
// refs say the price boxes default to 0.000 (3 decimals) and that setting is named for M.R.P, not Sale Rate. The sheet's
// value is asserted: 12.3456 -> 12.35.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates up to three items; all deleted at the end.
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

test('M.R.P / rates: zero, negative, very large, more than 2 decimals', { tag: ['@TC_MSTR_029', '@p2', '@masters', '@item-master', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_029', createsData: true });
  const zero = os.freshName('QA_Zero_MSTR029');
  const neg = os.freshName('QA_Neg_MSTR029');
  const big = os.freshName('QA_Big_MSTR029');
  const dec = os.freshName('QA_Dec_MSTR029');
  let bigSaved = false;

  /** F10, then: saved (the opening alert came: answered No) or refused (the app's message returned). */
  const tryToSave = async (what: string): Promise<{ saved: boolean; said: string }> => {
    const mark = await toastMark(app);
    await app.press('F10', { note: `F10 Save (${what})` });
    await app.sleep(5);
    const saved = await os.seen(app, 'Do you want to add item Opening');
    const said = `${await toastsSince(app, mark)} ${await windowsText(app)}`.trim();
    await app.note(`${what}: ${saved ? 'saved' : 'not saved'}; app said: ${said || '(nothing)'}`);
    await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Do you want to add item Opening', note: 'Opening: No (when asked)' });
    await app.sleep(2);
    return { saved, said };
  };
  /** Leave Create Item without saving (never answers the opening alert Yes). */
  const leaveForm = async () => {
    await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Do you want to add item Opening' });
    await os.home(app);
  };

  try {
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await app.useCompany(os.COMPANY);
    await itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await createForm(app);
    await app.assertValue('#txtProduct', '');
  });
  await test.step('3-7. In Product type QA-<ddmm>-Item-1; Unit PCS, HSN/SAC 12345678, Tax Category GST Sale - 12%, Company Others', async () => {
    await mandatory(app, zero);
  });
  await test.step('8. In M.R.P type 0 and Sale Rate 0; save (No to opening); note the result', async () => {
    await app.fill('#txtmrp', 0, { note: 'M.R.P 0' });
    await app.fill('#txtratea', 0, { note: 'Sale Rate 0' });
    // 0 is accepted
    await saveNoOpening(app);
  });
  await test.step('9. New item: type -10 in M.R.P; note whether the minus sign is accepted', async () => {
    await mandatory(app, neg);
    await app.fill('#txtmrp', '-10', { note: 'M.R.P -10' });
    const shown = await app.readValue('#txtmrp', 'negMrp');
    const minusKept = shown.includes('-');
    await app.note(`M.R.P shows ${JSON.stringify(shown)}: the minus sign is ${minusKept ? 'accepted in the box' : 'blocked'}`);
    if (minusKept) {
      // A negative rate is not accepted: minus blocked, or the save is refused with a message
      const r = await tryToSave('M.R.P -10');
      if (!app.failed) {
        expect(r.saved, 'an item with M.R.P -10 is not saved').toBe(false);
        expect(r.said, 'the refusal comes with a message').not.toBe('');
      }
    }
    await leaveForm();
  });
  await test.step('10. New item: type 99999999.99 in Sale Rate; save', async () => {
    await itemList(app);
    await createForm(app);
    await mandatory(app, big);
    await app.fill('#txtratea', '99999999.99', { note: 'Sale Rate 99999999.99' });
    const r = await tryToSave('Sale Rate 99999999.99');
    bigSaved = r.saved;
    // A very large value is saved exactly (checked in step 12) or refused with a message, never silently changed
    if (!app.failed && !r.saved) expect(r.said, 'refused with a message').not.toBe('');
    await leaveForm();
  });
  await test.step('11. New item: type 12.3456 in Sale Rate; press Tab and read the shown value', async () => {
    await itemList(app);
    await createForm(app);
    await mandatory(app, dec);
    await app.fill('#txtratea', '12.3456', { note: 'Sale Rate 12.3456' });
    await app.press('Tab', { target: '#txtratea' });
    await app.sleep(1);
    const shown = await app.readValue('#txtratea', 'decRate');
    // Extra decimals are rounded to the company's decimals (default 2): 12.35 (QUESTION at the top)
    if (!app.failed) expect(num(shown), `Sale Rate shown after Tab (${shown})`).toBeCloseTo(12.35, 5);
    await leaveForm();
  });
  await test.step('12. Open each saved item with F3 and read the stored rates', async () => {
    await openModify(app, zero);
    const m0 = await app.readValue('#txtmrp', 'zeroMrp');
    const s0 = await app.readValue('#txtratea', 'zeroSale');
    if (!app.failed) {
      expect(num(m0), `${zero}: M.R.P stored`).toBe(0);
      expect(num(s0), `${zero}: Sale Rate stored`).toBe(0);
    }
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    if (bigSaved) {
      await openModify(app, big);
      const sb = await app.readValue('#txtratea', 'bigSale');
      if (!app.failed) expect(Number(sb.replace(/,/g, '')), `${big}: Sale Rate stored exactly`).toBe(99999999.99);
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true });
    }
    await itemList(app, neg);
    if (!app.failed) expect(await rowCount(app, neg), `${neg} (negative M.R.P) is not saved`).toBe(0);
    await app.screenshot('TC_MSTR_029');
  });

  } finally {
  await app.cleanup(async () => {
    for (const n of [zero, neg, big, dec]) await removeItem(app, n);
    await os.home(app);
  });
  }
});
