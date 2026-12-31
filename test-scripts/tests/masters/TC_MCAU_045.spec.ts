// TC_MCAU_045: Item Groups picker opens with Spacebar and lists Multi Groups   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml + backend/config/case_details.json (the sheet steps below, word
// for word). careportal:307993 ('In Groups option, the user will press SpaceBar key... A Groups window will appear').
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 544 (Priyanka Dixit: "After open
// item list press f2 or click on create button").
// Live (base run 30-Dec-2026, masters/TC_MCAU_046 screenshot fail_step_57): Spacebar in Groups opens a drop-down LIST
// under the Groups box (Mobile Setup / QA_AutoSerial / QA_Mobile_Grp / seq / sequence / 'F2 - Create New'), not a
// window titled 'Groups'. The spec checks the picker that opens (its entries = the Group Master list, arrow keys +
// Enter) and logs whether a window titled 'Groups' exists; the case text's "window" is reported as a difference.
// Precondition data: 'Mobile Setup' (Serial No. Wise) and at least one more Multi Group - QA Mobile Trade has them
// (Mobile Setup, QA_AutoSerial, QA_Mobile_Grp, seq, sequence); 'Mobile Setup' is created only when it is missing.
// Settings: Parameters wise Inventory = Yes is only read. Test data typed: item name QA_Grp045_<time> (never saved).
// Destructive: no (nothing is saved; a missing 'Mobile Setup' would be created and kept).
// Written 16-Dec-2026 from the sheet steps; 30-Dec-2026 (tracker agent F5) drop-down picker; the click on Groups is
// checked (base run: the cursor stayed in Unit and Spacebar opened the Unit list). Live status:
// artifacts/tracker_2026-12-30/STATUS_F5.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as f5 from '../../lib/trackerF5Steps';

const GROUP = 'Mobile Setup';

test("Item Groups picker opens with Spacebar and lists Multi Groups → Item > + → cursor in Groups → Spacebar → the Groups list shows the company's Multi Groups → arrow keys to Mobile Setup + Enter → Groups = Mobile Setup → Esc, no item saved",
  { tag: ['@TC_MCAU_045', '@p3', '@masters', '@multigroup'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_045', createsData: false });
  const item = os.freshName('QA_Grp045');
  let names: string[] = [];
  try {
    await test.step("Preconditions: Parameters wise Inventory = Yes; at least two Multi Groups ('Mobile Setup' and the others)", async () => {
      await app.useCompany('QA Mobile Trade');
      await app.assertSetting('Parameters wise Inventory = Yes');
      await f5.multiGroupList(app);
      names = await f5.groupListNames(app);
      await app.note(`Group Master list: ${JSON.stringify(names)}`);
      if (!app.failed && !names.includes(GROUP)) {
        await f5.ensureSerialGroup(app, GROUP, ['IMEI Number', 'Model Name']);
        await f5.multiGroupList(app);
        names = await f5.groupListNames(app);
      }
      if (!app.failed) expect(names.length, 'test data: at least two Multi Groups').toBeGreaterThanOrEqual(2);
      if (!app.failed) expect(names, `test data: ${GROUP} is a Multi Group`).toContain(GROUP);
      await os.home(app);
    });

    await test.step('1. Open Master > Inventory Master > Item and press +', async () => {
      await f5.createItemForm(app);
      // live 30-Dec-2026 (PROBE_F5_1, base run): the form keeps the cursor in the first empty mandatory box - a click
      // in Groups left it in Product (empty) / Unit (base run: Spacebar opened the Unit list). The mandatory boxes
      // (Product, Unit, HSN/SAC, Tax Category, Company) are filled first, as a user must; nothing is saved.
      await f5.itemBasics(app, item);
    });

    await test.step("2. Click in the 'Groups' field", async () => {
      const there = await f5.focusGroups(app);
      if (!app.failed) expect(there, "the cursor is in the 'Groups' box").toBe(true);
    });

    let p: f5.PickerState = { open: false, entries: [], highlighted: '', html: '' };
    await test.step('3. Press Spacebar', async () => {
      await app.press('Space', { note: 'Spacebar' });
      await app.sleep(2);
      p = await f5.groupsPicker(app);
      const win = app.failed ? 0 : await app.page.locator('xpath=//ngb-modal-window[.//*[normalize-space(text())="Groups"]]').filter({ visible: true }).count();
      await app.note(`after Spacebar: window titled 'Groups': ${win > 0}; drop-down list under Groups: ${JSON.stringify(p.entries)}, highlighted '${p.highlighted}'; html ${p.html.slice(0, 300)}`);
      await app.screenshot('TC_MCAU_045_picker');
      if (!app.failed) expect(p.open, 'Spacebar opens the Groups picker (a list under the Groups box)').toBe(true);
    });

    await test.step('4. Read the list in the window that opens', async () => {
      if (!app.failed) expect(p.entries, 'it lists Mobile Setup').toContain(GROUP);
      if (!app.failed) expect(p.entries, `it lists the company's Multi Groups (${names.join(', ')})`).toEqual(expect.arrayContaining(names));
    });

    await test.step("5. Use the arrow keys to highlight 'Mobile Setup' and press Enter", async () => {
      const at = p.entries.indexOf(GROUP);
      // live F5_3 30-Dec-2026: the list opens with its first entry (Mobile Setup) highlighted - the arrow keys are still
      // used: ArrowDown must move the highlight off it, then the loop below walks back with ArrowUp
      if (!app.failed && p.highlighted === GROUP && p.entries.length > 1) {
        await app.press('ArrowDown', { note: 'ArrowDown' });
        await app.sleep(0.6);
        const moved = (await f5.groupsPicker(app)).highlighted;
        await app.note(`after ArrowDown the highlight is '${moved}'`);
        if (!app.failed) expect(moved, 'ArrowDown moves the highlight to the next group').toBe(p.entries[at + 1] ?? p.entries[0]);
        await app.press('ArrowUp', { note: 'ArrowUp' });
        await app.sleep(0.6);
      }
      for (let k = 0; k < p.entries.length + 2 && !app.failed; k++) {
        const now = (await f5.groupsPicker(app)).highlighted;
        if (now === GROUP) break;
        // highlight unknown: step down from the top as many times as the entry's place in the list
        if (!now && k >= at) break;
        await app.press('ArrowDown', { note: `ArrowDown (highlighted '${now}')` });
        await app.sleep(0.6);
      }
      await app.note(`highlighted before Enter: '${(await f5.groupsPicker(app)).highlighted}'`);
      await app.press('Enter', { note: 'Enter' });
      await app.sleep(2);
      await app.assertValue('#Groupname', GROUP, { note: 'Enter puts the highlighted group in the Groups field' });
      const after = await f5.groupsPicker(app);
      if (!app.failed) expect(after.open, 'and closes the list').toBe(false);
    });

    await test.step('6. Press Esc to close Create Item without saving', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { optional: true, insideModal: true, note: 'Yes, close without saving (when asked)' });
      await app.sleep(2);
      await f5.leaveItemForm(app);
      if (!app.failed) expect(await f5.itemListed(app, item), 'no item is saved').toBe(false);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await f5.leaveItemForm(app);
      await os.home(app);
      await f5.removeItem(app, item);   // only if it was saved after all
    });
  }
});
