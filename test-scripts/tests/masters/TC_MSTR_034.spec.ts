// TC_MSTR_034: Visibility Hide on an item   (P2; scenario IM-19)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps, word for word in the steps).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 557 (Priyanka Dixit):
//   remark "Hide item will not visible on transaction".
// Expected (sheet): item saves with "Record saved successfully"; F3 shows Visibility = Hide; the OWNER still sees the item
//   in the billing item list; the OPERATOR does not see it (regression Jira MBC-3602: hidden items still showing in the
//   sale bill).
// CASE TEXT vs REMARK: the sheet says the owner still sees a hidden item in the bill; Priyanka says a hidden item is not
//   visible on transactions (for anyone). This spec keeps the sheet's owner expectation as the assert and records what
//   the owner really sees; the report says which one the app follows.
// Code KB: User Power 1 'View Hide Ledger & Item - MASTER POWER' (default N for super admin, admin, manager and operator;
//   registry:power:1) - no backend read of it was found; the transaction item list (usp_ItemDataNew_Tran) takes an
//   @isHide parameter. Not enough to settle the owner rule from code.
// Control (added, no change to the case): a second fresh item QA-<run>-Show with Visibility left as it is, searched in
//   the same Select Item list, proves the list does show a new item without stock (so a missing hidden item is due to
//   Hide, not to the stock filter).
// PARTLY NOT AUTOMATABLE: steps 13 (log in as the operator and search the item in a sale bill) need a second, operator
//   MargBooks login with its own password; the automation has only owner logins and may not create users or change
//   rights. The spec runs the owner half (steps 1-12, 14) live and records the operator half as not automatable
//   (annotation 'not-automatable'; the test result is the owner half).
// Test data the script makes itself: items QA-<ddHHmmss>-Hide and QA-<ddHHmmss>-Show (fresh per run, no stock, no bills),
//   party QA_Party_Debtor when missing (QA data); both items are deleted at the end; no bill is saved.
// Company: QA GST Billing General (the sheet: QA Billing General, "any QA trade company works").
// Destructive: creates two items (deleted at the end).
// Written 30-Dec-2026 (tracker agent M8); live status: see artifacts/tracker_2026-12-30/STATUS_M8.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as m8 from '../../lib/trackerM8Steps';
import { ensureQaData } from '../../lib/qaData';

const PARTY = 'QA_Party_Debtor';

test('Visibility Hide on an item → Create Item QA-<run>-Hide with Unit PCS, HSN 12345678, GST Sale - 12%, Company Others → Visibility = Hide → F10 → "Record saved successfully", opening No → F3 shows Visibility Hide → owner opens Sale > Bill, types the item in the item column → owner still sees it → (operator half: not automatable) → Esc without saving → items deleted',
  { tag: ['@TC_MSTR_034', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_034', createsData: true });
  const st = m8.stamp();
  const hidden = `QA-${st}-Hide`;
  const shown = `QA-${st}-Show`;
  let visSel: string | null = null;
  let ownerSees = { rows: -1, total: '' };
  let controlSees = { rows: -1, total: '' };

  try {
    await test.step('Precondition: QA GST Billing General, owner login; party QA_Party_Debtor; control item QA-<run>-Show saved (Visibility as it comes)', async () => {
      await app.useCompany(os.COMPANY);
      const data = await ensureQaData(app, [PARTY], (m) => console.log(`  [data] ${m}`));
      if (!app.failed) expect(data.failed, `test data ${PARTY} is there`).toEqual({});
      await m8.createItem(app, shown);
    });

    await test.step('1-2. Open Master > Inventory Master > Item (Item List); press F2 (Create Item opens with Product empty)', async () => {
      await m8.itemList(app);
      await m8.createForm(app);
      await app.assertValue('#txtProduct', '');
    });

    await test.step('3-7. Product QA-<ddmm>-Hide; Unit PCS; HSN/SAC 12345678; Tax Category GST Sale - 12%; Company Others', async () => {
      await m8.mandatory(app, hidden);
    });

    await test.step('8-9. Open the other info / advance info part of Create Item; set "Visibility" = Hide', async () => {
      visSel = await m8.findVisibility(app);
      await app.note(`Visibility box: ${visSel ?? '(not found)'}`);
      if (!visSel) await app.screenshot('TC_MSTR_034_no_visibility');
      if (!app.failed) expect(visSel, 'the Create Item form has a Visibility box with the option Hide').not.toBeNull();
      if (visSel) {
        await app.select(visSel, 'Hide', { note: 'Visibility = Hide' });
        await app.sleep(1);
        if (!app.failed) expect(await m8.selectedText(app, visSel), 'Visibility shows Hide').toBe('Hide');
      }
    });

    await test.step('10-11. Press F10 -> "Record saved successfully"; alert "Do you want to add item Opening" -> No', async () => {
      await m8.saveNoOpening(app);
      await os.home(app);
    });

    await test.step('Expected 1: F3 shows Visibility = Hide', async () => {
      await m8.openModify(app, hidden);
      const sel = (await m8.findVisibility(app)) ?? visSel;
      const v = sel ? await m8.selectedText(app, sel) : '';
      await app.note(`Modify Item of ${hidden}: Visibility = ${v || '(not read)'}`);
      await app.screenshot('TC_MSTR_034_f3');
      if (!app.failed) expect(v, 'F3 shows Visibility = Hide').toBe('Hide');
      await os.home(app);
    });

    await test.step('12. As owner: open Sale > Bill and type QA-<ddmm>-Hide in the item column', async () => {
      await os.newSaleBill(app);
      await os.pickParty(app, PARTY);
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party is ${PARTY}` });
      controlSees = await m8.saleItemListed(app, shown);
      await app.note(`Owner, Select Item, control ${shown} (Visibility as created): ${controlSees.rows} row(s); ${controlSees.total}`);
      ownerSees = await m8.saleItemListed(app, hidden);
      await app.note(`Owner, Select Item, ${hidden} (Visibility Hide): ${ownerSees.rows} row(s); ${ownerSees.total}`);
      await app.screenshot('TC_MSTR_034_owner_bill');
    });

    await test.step('Expected 2: the owner still sees the item in the billing item list', async () => {
      if (!app.failed) {
        expect(controlSees.rows, `control: a new item without stock (${shown}) is listed in Select Item`).toBeGreaterThan(0);
        expect(ownerSees.rows, `owner: hidden item ${hidden} is still listed in the sale bill item list (sheet). Priyanka: "Hide item will not visible on transaction"`).toBeGreaterThan(0);
      }
    });

    await test.step('13. Log in as the operator, open Sale > Bill and type QA-<ddmm>-Hide (not automatable: no operator login)', async () => {
      test.info().annotations.push({ type: 'not-automatable', description: 'step 13 / expected 3 (operator does not see the hidden item) needs a second, operator MargBooks login; only owner logins exist for the automation and users / rights may not be created or changed' });
      await app.note('Operator half NOT AUTOMATABLE: no operator login for the scripts (owner half checked above)');
    });

    await test.step('14. Esc out of the bill without saving', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('Clean-up: delete QA-<run>-Hide and QA-<run>-Show', async () => {
        await os.home(app);
        await m8.removeItem(app, hidden);
        await m8.removeItem(app, shown);
        await os.home(app);
      });
    });
  }
});
