// TC_CCM_020: Filter by Cost Centre Group lists only the centres of that group   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_020 (3. Cost Centre Master).
// Sheet: scenario "Verify group-wise centre listing"; steps "Open each group in the master."; expected "Only the Cost Centres belonging to the selected group are displayed."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres (made when absent).
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Group-wise centre listing → Cost Centre List → 'Filter by Cost Centre Group' = each group in turn → only that group's Cost Centres are listed (same set as the API)",
  { tag: ['@TC_CCM_020', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_020', createsData: false });
  try {
    await test.step('1. Open the Cost Centre master', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureKeyData(app);
      await cc.openList(app, 'centre');
    });
    await test.step('2. Open each group (Filter by Cost Centre Group): only its Cost Centres are displayed', async () => {
      const groups = (await cc.options(app, cc.GROUP_FILTER)).filter((g) => g !== 'All Cost Centre Groups');
      const api = await cc.apiGroups(app);
      for (const g of groups) {
        await app.select(cc.GROUP_FILTER, g, { note: `Filter: ${g}` });
        await app.sleep(1.5);
        const rows = await cc.listRows(app);
        const gid = api.find((x) => x.GroupName === g.trim())?.linkid ?? 0;
        const want = (await cc.apiCentres(app, gid)).map((c) => c.CostCentreName).sort();
        halt(app);
        await app.note(`${g}: listed ${rows.map((r) => r.name).join(', ')}`);
        expect(rows.map((r) => r.name).sort(), `${g}: the listed Cost Centres are the group's own`).toEqual(want);
        if (g === cc.DEPT) expect(rows.map((r) => r.name).sort(), 'Department shows its key-data centres').toEqual(expect.arrayContaining(cc.DEPT_CENTRES));
        if (g === cc.ZONE) expect(rows.every((r) => r.cus_UnderGroupName === cc.ZONE), 'Zone shows only Zone centres').toBe(true);
      }
      await app.screenshot('TC_CCM_020');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
