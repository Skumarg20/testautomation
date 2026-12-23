// TC_CMAS_058: Payment Voucher with Cost Centre: an expense ledger with Cost Centre = Yes / Allocation = Yes is allocated
// to a cost centre on the payment   (P2)
// Rewritten 18-Dec-2026 to the manual-QA review (Need Correction, 'Payment Voucher with Cost Centre in MargBooks', 19 steps):
// 1-5 Masters > Ledger > Create an expense ledger with Cost Centre = Yes and Allocation = Yes; 6-8 Masters > Accounts
// Master > Cost Centre > Create (name, Save); 9-19 Payment > F2 > date > Payment Mode Cash > Account the new ledger >
// amount, Enter > Cost Centre Allocation window > the cost centre > amount, Enter > Save > F10.
// Expected (reviewer): the payment is saved with the expense ledger mapped to the cost centre and the allocated amount.
// The ledger fields are found by their captions: the code KB (CostCenter_UI_Component_Mapping.md) names them 'Cost Centre
// Applicable' and 'Preallocate' (Yes/No, shown for Indirect/Direct Expenses/Incomes when Cost Centre Management = Yes).
// A cost centre needs a Cost Centre Group ('Select a Cost Centre Group!'): the group is made first (ensure-step).
// Settings: Cost Centre Management = Yes (put back by the fixture). Fresh names per run.
// Destructive: creates a cost-centre group, a cost centre, a ledger and one payment of 500 in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const LAST = '(//ngb-modal-window)[last()]';
const CC_WINDOW = /Cost\s*Cent(re|er)|Allocation/i;

async function newLedgerInGroup(app: App, name: string, group: string): Promise<void> {
  await os.newSaleBill(app);
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { insideModal: true, note: `Ledger Name ${name}` });
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', group.slice(0, 11), { insideModal: true, note: `Account Group ${group}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a or self::span or self::div][normalize-space()="${group}"]`, { insideModal: true, note: group });
  await app.assertValue('#drpAccountGroup', group);
  await app.press('F10', { target: '#txtlegername', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Cost Centre Group / Cost Centre master: Create -> Name (-> Under Group) -> Save; the new row is listed. */
async function newCostMaster(app: App, kind: 'group' | 'centre', name: string, group?: string): Promise<void> {
  await os.home(app);
  await app.goto(kind === 'group' ? '/mstr/costcentregroup' : '/mstr/costcentre');
  await app.waitText(kind === 'group' ? 'Cost Centre Group' : 'Cost Centre');
  await app.sleep(3);
  await app.click('xpath=//button[contains(normalize-space(.),"Create")]', { note: 'Create' });
  await app.sleep(2);
  // live 18-Dec-2026 (probe): 'Create Cost Centre' window: #txtCcName (Cost Centre Name *), #selCcGroup (Under Group *)
  await app.fill(`xpath=(${LAST}//input[@type="text"])[1]`, name, { insideModal: true, note: `Name ${name}` });
  if (group) await app.select(`xpath=(${LAST}//select)[1]`, group, { insideModal: true, note: `Under Group ${group}` });
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${LAST}//button[contains(normalize-space(.),"Save")]`, { insideModal: true, note: 'Save' });
  for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
  await app.note(`Save of ${kind} ${name}: ${await toasts()}`);
  await app.press('Escape', { optional: true, ifText: 'Under Group' });
  await app.sleep(2);
  await app.assertText(name, { note: `${name} is listed` });
  await os.home(app);
}

/** The select right after the first caption matching `re` in the open Create Party form. */
async function selectAfter(app: App, re: RegExp): Promise<string> {
  const id = await app.page.evaluate((src) => {
    const r = new RegExp(src, 'i');
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const labels = [...document.querySelectorAll('label, span, div, p, td')].filter((e) => vis(e) && e.childElementCount === 0 && r.test((e as HTMLElement).innerText || ''));
    for (const l of labels) {
      let n: Element | null = l;
      for (let up = 0; up < 4 && n; up++, n = n.parentElement) {
        const s = n.querySelector('select');
        if (s && vis(s)) { if (!s.id) s.id = 'qa_sel_' + Math.random().toString(36).slice(2, 8); return s.id; }
      }
    }
    return '';
  }, re.source);
  return id ? `select#${id}` : '';
}

/** Steps 1-5: Masters > Ledger > Create: an expense ledger with Cost Centre = Yes and Allocation = Yes. */
async function costLedger(app: App, name: string, ccg: string, cc: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Masters > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2', { note: 'Create' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', 'Indirect Exp', { note: 'Account Group Indirect Expenses' });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Indirect Expenses"]', { note: 'Indirect Expenses' });
  await app.sleep(2.5);
  await app.screenshot('TC_CMAS_058_ledger_form');
  // live 18-Dec-2026 (probe): 'Cost Centre Applicable' = select#ddlCostCentreApplicable (No / Yes)
  await app.select('select#ddlCostCentreApplicable', 'Yes', { note: 'Cost Centre (Applicable) = Yes' });
  await app.sleep(1.5);
  const alloc = await selectAfter(app, /alloc/);
  expect(alloc, "the ledger form shows an 'Allocation' (Preallocate) field").not.toBe('');
  await app.select(alloc, 'Yes', { note: 'Allocation = Yes' });
  await app.sleep(2);
  const win = await om.windowsText(app);
  await app.note(`after Allocation = Yes: ${win.replace(/\s+/g, ' ').slice(0, 300) || '(no window)'}`);
  await app.screenshot('TC_CMAS_058_ledger_allocation');
  // live 18-Dec-2026: Preallocate = Yes opens 'Define % by Cost Centre Group - <ledger>' ('Each selected group must
  // total 100.00 %'; the groups are buttons: 'Switch on at least one Cost Centre Group, add a Cost Centre and allocate
  // the amount'; F10 Submit). The ledger cannot be saved without it, so the cost centre is made before the ledger.
  if (/Define %/i.test(win)) {
    await app.click(`xpath=${LAST}//*[self::button or self::span or self::label or self::div][normalize-space()="${ccg}"]`, { insideModal: true, note: `Switch on group ${ccg}` });
    await app.sleep(2);
    await app.screenshot('TC_CMAS_058_define_group_on');
    await app.note(`Define % after the group: ${(await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 500)}`);
    const sel = app.page.locator(`xpath=${LAST}//select[option[normalize-space()="${cc}"]]`).first();
    if (await sel.count()) await sel.selectOption({ label: cc });
    else {
      await app.click(`xpath=(${LAST}//*[contains(normalize-space(.),"Add") and (self::button or self::a)])[1]`, { insideModal: true, optional: true, note: 'Add a Cost Centre' });
      await app.sleep(1.5);
      const sel2 = app.page.locator(`xpath=${LAST}//select[option[normalize-space()="${cc}"]]`).first();
      if (await sel2.count()) await sel2.selectOption({ label: cc });
      else await app.clickText(cc, { insideModal: true, note: `Cost centre ${cc}` });
    }
    await app.sleep(1);
    const pct = app.page.locator(`xpath=${LAST}//input[not(@type="checkbox") and not(@type="hidden") and not(@readonly)]`).last();
    await pct.fill('100').catch(() => undefined);
    await pct.press('Tab').catch(() => undefined);
    await app.sleep(1);
    await app.screenshot('TC_CMAS_058_define_100');
    await app.note(`Define % before Submit: ${(await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 500)}`);
    await app.click(`xpath=${LAST}//button[contains(normalize-space(.),"Submit")]`, { insideModal: true, note: 'F10 Submit' });
    await app.sleep(2);
  }
  if (await app.page.locator('#ddlstation:visible').count()) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save the expense ledger' });
  for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
  const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
  await app.note(`Save ledger: ${said}`);
  expect(said, 'the expense ledger is saved').toMatch(/Record Saved Successfully/i);
  await app.sleep(2);
  await os.home(app);
  return said;
}

test('Payment Voucher with Cost Centre → Ledger > Create expense ledger, Cost Centre = Yes, Allocation = Yes → Cost Centre > Create (name, Save) → Payment F2, date, Payment Mode Cash, Account the expense ledger, 500, Enter → Cost Centre Allocation window: the cost centre, 500, Enter, Save → F10 → payment saved and listed with the cost centre allocation of 500',
  { tag: ['@TC_CMAS_058', '@p2', '@accounting', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_058', createsData: true });
  const ccg = os.freshName('QA_CCG_CMAS_058');
  const cc = os.freshName('QA_CC_CMAS_058');
  const expense = os.freshName('QA_Exp_CC_CMAS_058');

  await test.step('Precondition: company, Cost Centre Management = Yes, a Cost Centre Group for the new centre', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Cost Centre Management = Yes');
    await newCostMaster(app, 'group', ccg);
  });

  await test.step('6-8. Masters > Accounts Master > Cost Centre > Create (F2): Cost Centre Name, Save (made first: Allocation = Yes on the ledger needs it)', async () => {
    await newCostMaster(app, 'centre', cc, ccg);
  });

  await test.step('1-5. Masters > Accounts Master > Ledger > Create: expense ledger, Cost Centre = Yes, Allocation = Yes (100 % to the cost centre), Save', async () => {
    await costLedger(app, expense, ccg, cc);
  });

  await test.step('9-11. Accounting Trans. > Payment > Create (F2); enter the Voucher Date', async () => {
    await os.home(app);
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.waitText('Payment Voucher');
    await app.sleep(2.5);
  });

  await test.step('12. Payment Mode: Spacebar, Cash ledger', async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account' });
    await app.sleep(1.5);
  });

  await test.step('13-14. Account: the expense ledger; amount 500, Enter', async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, expense, { insideModal: true, note: `Search ${expense}` });
    await app.sleep(2.5);
    await app.click(`xpath=${LAST}//div[@col-id][normalize-space()="${expense}"]`, { insideModal: true, note: expense });
    await app.press('Enter');
    await app.sleep(2);
    await app.press('Control+A', { target: '#txt-drAmount-0' });
    for (const ch of '500') await app.press(ch, { target: '#txt-drAmount-0', note: 'Amount 500' });
    await app.press('Enter', { target: '#txt-drAmount-0' });
    await app.sleep(1.5);
    await app.press('Enter', { optional: true, unlessText: 'Cost Cent', note: 'Short amount 0' });
    await app.sleep(2.5);
  });

  await test.step('15-18. The Cost Centre Allocation window appears: select the cost centre, amount 500, Enter, verify, Save', async () => {
    const txt = await om.windowsText(app);
    await app.screenshot('TC_CMAS_058_allocation');
    expect(txt, 'the Cost Centre Allocation window appears').toMatch(CC_WINDOW);
    // live 19-Dec-2026: 'Cost Centre Allocation - <ledger>' (Amount: 500.00; group buttons; rows: Cost Centre <select>,
    // %, Amount; Allocated / Pending; F10 Submit), pre-filled from the ledger's preallocation
    const sel = app.page.locator(`xpath=${LAST}//select[option[normalize-space()="${cc}"]]`).first();
    expect(await sel.count(), `the allocation offers the cost centre ${cc}`).toBeGreaterThan(0);
    const shown = await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex]?.text.trim() || ''; });
    if (shown !== cc) await sel.selectOption({ label: cc });
    const amt = app.page.locator(`xpath=(${LAST}//select[option[normalize-space()="${cc}"]]/following::input[not(@type="checkbox") and not(@type="hidden")])[2]`).first();
    if (os.num(await amt.inputValue().catch(() => '')) !== 500) {
      await amt.fill('500');
      await amt.press('Tab');
      await app.sleep(1);
    }
    const t2 = (await om.windowsText(app)).replace(/\s+/g, ' ');
    await app.screenshot('TC_CMAS_058_allocated');
    await app.note(`allocation: ${t2.slice(0, 400)}`);
    expect(await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex]?.text.trim() || ''; }), `the allocation row is ${cc}`).toBe(cc);
    expect(os.num(await amt.inputValue()), 'the allocated amount is 500').toBe(500);
    expect(t2, 'Allocated 500.00, Pending 0.00').toMatch(/Allocated\s*500\.00\s*Pending\s*0\.00/);
    await app.click(`xpath=${LAST}//button[contains(normalize-space(.),"Submit")]`, { insideModal: true, note: 'F10 Submit the allocation' });
    await app.sleep(2);
  });

  await test.step('19. Press F10 to save the Payment Voucher', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save (F10)' });
    for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    const said = `${await toasts()} ${await om.windowsText(app)}`;
    await app.note(`Save payment: ${said.replace(/\s+/g, ' ')}`);
    expect(said, 'the payment voucher is saved').toMatch(/Saved Successfully|Select Format/i);
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await os.leave(app);
  });

  await test.step('Expected: the payment is saved with the expense ledger mapped to the cost centre and the allocated amount', async () => {
    await app.openScreen('payment', { note: 'Payment Voucher List' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    const row = `xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${expense}"]][.//div[@col-id="tmp_amount" and contains(.,"500.00")]]`;
    await app.assertVisible(row, { note: `the payment of ${expense} 500.00 is listed` });
    await app.click(`${row}//div[@col-id="tmp_ledgername"]`, { note: 'The payment' });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.press('F3', { optional: true, note: 'Modify (to open the allocation)' });
    await app.sleep(2);
    // live 19-Dec-2026: the saved voucher shows an Allocation column with a '% Edit Allocation' button on the Dr line
    await app.click('xpath=(//*[self::button or self::a][contains(normalize-space(.),"Edit Allocation")])[1]', { note: '% Edit Allocation of line 1' });
    await app.sleep(2.5);
    const t = (await om.windowsText(app)).replace(/\s+/g, ' ');
    await app.screenshot('TC_CMAS_058_saved_allocation');
    await app.note(`saved allocation: ${t.slice(0, 400)}`);
    expect(t, `the saved payment is mapped to ${cc}`).toContain(cc);
    expect(t, 'with the allocated amount 500.00').toMatch(/500\.00/);
    await os.leave(app);
  });

  await os.home(app);
});
