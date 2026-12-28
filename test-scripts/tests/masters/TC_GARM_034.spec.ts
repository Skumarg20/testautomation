// TC_GARM_034: Opening stock per variant generates a barcode per variant in serial order (MBC-4115)   (P2)
// Source: D:\Merged_Test_Cases.xlsx (Tester Priyanka) + test-cases/trades/trade_garment.yaml.
// Steps (sheet): create a new item with Groups = QA_Garment and Save; Yes to 'Do you want to add item Opening'; enter
// S x1, M x1, L x1 and save; Item List > item > barcode icon; read the barcode of each row.
// Expected (sheet): each variant has its own barcode; the barcodes are consecutive numbers continuing the series from
// Pattern Start From (1111xxxx).
// Reviewer remark: "Open Control Room, search 'barcode management', set it 'Yes', click Configure and set Barcode
// Required as 'parameter'". Barcode Management is a ONE-WAY Control Room setting (the tool never changes it, see
// company/TC_GARM_008): its Configure window is only READ here; when Barcode Management is not Yes, or Barcode Required
// is not 'Parameter wise' / Numbering Style not 'Automatic', the test stops as BLOCKED (EnvironmentNotReady) instead of
// switching a one-way setting.
// Screens: Configure window of 'Barcode Management' as company/TC_GARM_008; Create Item as lib/testData.ensureItem with
// Groups via lib/serialSteps.pickItemGroup (Spacebar list); group QA_Garment (Size / Color / Style, Manual) created when
// missing as masters/TC_GARM_028; the variant window (lib/variantSteps: BarCode | Design/Color/Size | Qty ..., #btnSave);
// Item List barcode icon -> 'Barcode Printing' grid read by header text (lib/barcodeSteps.fromItemList / gridRows).
// UNVERIFIED (never run: the run login anuj has no QA Garment company, 25-Dec-2026): the opening-stock window of a
// parameter item is taken to be the variant window (as the purchase one); when the plain 'Opening' window shows instead,
// Qty 3 is typed there and the variant window is expected after Enter.
// Test data the script makes itself: a NEW item QA_Var_034_<time> per run. Destructive: the item keeps its opening stock
// (an item with stock cannot be deleted), only in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ss from '../../lib/serialSteps';
import * as vs from '../../lib/variantSteps';
import * as bc from '../../lib/barcodeSteps';
import * as crUi from '../../lib/crUi';
import { EnvironmentNotReady } from '../../lib/errors';

const CO = 'QA Garment';
const GROUP = 'QA_Garment';
const SIZES = ['S', 'M', 'L'];
const WIN = '(//ngb-modal-window)[last()]';
const CONFIGURE = "xpath=//div[contains(@class,'row')][./div[normalize-space()='Barcode Management']]//button[normalize-space()='Configure']";
const lower = (s: string) => `translate(normalize-space(text()),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="${s.toLowerCase()}"`;
const fieldX = (l: string) => `xpath=${WIN}//*[${lower(l)}]/following::*[self::select or self::input][not(@type="hidden")][1]`;

async function valueOf(app: App, sel: string): Promise<string> {
  return app.page.locator(sel).first().evaluate((e) => {
    if (e.tagName === 'SELECT') { const s = e as HTMLSelectElement; return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : ''; }
    return String((e as HTMLInputElement).value ?? '').trim();
  }).catch(() => '');
}

async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Group QA_Garment (Size, Color, Style) in the Multi Group list; created when missing (as masters/TC_GARM_028). */
async function ensureGroup(app: App): Promise<void> {
  await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
  await app.waitText('Group Master');
  await app.fill('input[placeholder="Search here.."] >> visible=true', GROUP, { note: `Search ${GROUP}` });
  await app.sleep(2.5);
  if (app.failed || (await app.page.locator(`xpath=//div[@role="row"][.//div[normalize-space()="${GROUP}"]]`).count())) {
    await app.note(`TEST DATA: group ${GROUP} is there`);
    return;
  }
  await app.note(`TEST DATA: group ${GROUP} is missing in this company: creating it (Size, Color, Style)`);
  await app.press('F2');
  await app.sleep(2);
  await app.fill('#txtGroupname', GROUP);
  await app.click('#txtisParameter', { note: 'Parameter Wise' });
  for (const p of ['Size', 'Color', 'Style']) {
    await app.fill('#txtparamname', p);
    await app.select('select[formcontrolname="parammethod"] >> nth=0', 'Manual');
    await app.clickText('Save Parameter');
    await app.click('#btnOk', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
  await app.press('F10', { note: 'Save the group' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
}

test('Opening Stock Per Variant Gives A Barcode Per Variant In Serial Order → QA Garment → Barcode Management Yes, Barcode Required Parameter Wise, Numbering Automatic → Create Item In Group QA_Garment → Save → Add Item Opening Yes → S x1, M x1, L x1 → Save → Item List Barcode Icon → Own Barcode Per Variant, Consecutive From Pattern Start From',
  { tag: ['@TC_GARM_034', '@p2', '@masters', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_034', createsData: true });
  const item = os.freshName('QA_Var_034');
  let patternStart = '';

  await test.step('0. Control Room: Barcode Management = Yes; Configure: Barcode Required = Parameter wise, Numbering Style = Automatic (read only)', async () => {
    await app.useCompany(CO);
    await crUi.openControlRoom(app);
    await crUi.search(app, 'Barcode Management');
    const managed = await app.page.locator(CONFIGURE).count();
    if (!managed) throw new EnvironmentNotReady('Barcode Management is not Yes in QA Garment (one-way setting: not switched by the test)');
    await app.click(CONFIGURE, { note: 'Barcode Management > Configure' });
    await app.sleep(2);
    const required = await valueOf(app, fieldX('Barcode Required'));
    const style = await valueOf(app, fieldX('Barcode Numbering Style'));
    patternStart = await valueOf(app, fieldX('Pattern Start From'));
    await app.note(`Barcode Required '${required}', Numbering Style '${style}', Pattern Start From '${patternStart}'`);
    await app.screenshot('TC_GARM_034_barcode_settings');
    await app.press('Escape', { note: 'Close the configure window (nothing changed)' });
    await app.click(`xpath=${WIN}//button[normalize-space()="No" or normalize-space()="Don't Save"]`, { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { note: 'Leave the Control Room' });
    await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true });
    await app.sleep(2);
    if (required !== 'Parameter wise' || style !== 'Automatic') {
      throw new EnvironmentNotReady(`Barcode Required is '${required}' and Numbering Style '${style}' (needed: Parameter wise / Automatic; one-way, not switched)`);
    }
    expect(patternStart, 'Pattern Start From holds a number').toMatch(/^\d+$/);
    await ensureGroup(app);
  });

  await test.step(`1. Create a new item ${item} with Groups = ${GROUP} and Save`, async () => {
    await os.home(app);
    await app.press('Alt+i', { note: 'Item List (Alt+I)' });
    await app.waitText('Item List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Create Item');
    await app.sleep(3);
    await app.fill('#txtProduct', item, { note: `Product ${item}` });
    await app.click('#unit', { note: 'Unit 1st' });
    await app.sleep(1);
    for (const k of 'PCS') await app.press(k);
    await app.sleep(2);
    await app.press('Enter', { note: 'Take PCS' });
    await app.sleep(1);
    await app.assertValue('#unit', 'PCS');
    await app.click('#hsn', { note: 'HSN/SAC' });
    await app.press('Space', { note: 'HSN list' });
    await app.sleep(2);
    await app.press('Enter', { note: 'Take the first HSN' });
    await app.sleep(1.5);
    await app.press('Space', { note: 'Tax Category list' });
    await app.sleep(2);
    await app.press('Enter', { note: 'Take a tax category' });
    await app.sleep(1.5);
    await app.click('#txtcompName', { note: 'Company' });
    await app.press('Space');
    await app.waitText('Select Agency');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
    await app.press('Enter');
    await app.sleep(1.5);
    await ss.pickItemGroup(app, GROUP);
    await app.sleep(1);
    await app.assertValue('#Groupname', GROUP, { note: `Groups = ${GROUP}` });
    await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save' });
    await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
  });

  await test.step('2-3. Yes to "Do you want to add item Opening"; enter S x1, M x1, L x1 and save', async () => {
    await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening' });
    await app.sleep(3);
    if (!(await app.page.locator(`xpath=${vs.VWIN}`).count())) {
      const qty = app.page.locator('#itemOpening:visible, #opening:visible').first();
      if (await qty.count()) {
        await qty.fill(String(SIZES.length));
        await app.note(`Opening window: Qty ${SIZES.length}, then the variant window`);
        await app.press('Enter');
        await app.sleep(3);
      }
    }
    await app.assertVisible(`xpath=${vs.VWIN}`, { note: 'the variant window of the opening stock' });
    await vs.variantRows(app, SIZES.map((size) => ({ size, qty: 1 })));
    await vs.variantOk(app);
    await app.click(`${WIN}//button[contains(normalize-space(.),"Save")] >> visible=true`, { optional: true, insideModal: true, note: 'Save the opening (when its window is still open)' });
    await app.sleep(3);
    await os.home(app);
  });

  await test.step('4-5. Item List > item > barcode icon: read the barcode of each row', async () => {
    await bc.fromItemList(app, item);
    const rows = await bc.gridRows(app);
    await app.screenshot('TC_GARM_034');
    if (app.failed) return;
    const bySize = SIZES.map((s) => bc.col(rows.find((r) => bc.col(r, 'Size') === s), 'Barcode', 'BarCode'));
    await app.note(`Barcodes S/M/L: ${JSON.stringify(bySize)} (Pattern Start From ${patternStart})`);
    for (const [i, b] of bySize.entries()) expect(b, `variant ${SIZES[i]} has its own barcode`).toMatch(/^\d+$/);
    expect(new Set(bySize).size, 'each variant has a different barcode').toBe(SIZES.length);
    const nums = bySize.map(Number).sort((a, b) => a - b);
    expect(nums[1] - nums[0], 'barcodes are consecutive numbers (1st -> 2nd)').toBe(1);
    expect(nums[2] - nums[1], 'barcodes are consecutive numbers (2nd -> 3rd)').toBe(1);
    expect(nums[0], `the series continues from Pattern Start From ${patternStart}`).toBeGreaterThanOrEqual(Number(patternStart));
    expect(String(nums[0]).slice(0, 4), 'the barcodes carry the prefix of Pattern Start From').toBe(patternStart.slice(0, 4));
    await bc.closeWindows(app);
  });

  await app.cleanup(async () => {
    await bc.closeWindows(app);
    await os.home(app);
  });
});
