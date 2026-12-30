// TC_CCM_016: Cost Centres under different groups are linked to their own group   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_016 (3. Cost Centre Master).
// Sheet: scenario "Create centres under different groups"; steps "Create East under Zone and Accounts under Department."; expected "Each centre is linked to the correct group."; manual status: Pass.
// East and Accounts already exist (key data; unique names per company): the case makes East_<time> and Accounts_<time>.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres (made when absent); fresh Cost Centres East_<time> (Zone) and Accounts_<time> (Department).
// Destructive: creates two Cost Centres (fresh names) and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Centres under different groups → create East_<time> under QA_CC_Zone and Accounts_<time> under QA_CC_Department → each listed and saved under its own group",
  { tag: ['@TC_CCM_016', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_016', createsData: true });
  const t = os.freshName('').slice(1);
  const east = `East_${t}`;
  const acc = `Accounts_${t}`;
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Create East under Zone and Accounts under Department', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      ids = await cc.ensureKeyData(app);
      for (const [n, g] of [[east, cc.ZONE], [acc, cc.DEPT]]) {
        const out = await cc.createCentre(app, { name: n, group: g });
        halt(app);
        expect(out.notes.some((x) => /saved successfully/i.test(x.text)), `${n} saved (${out.text})`).toBe(true);
      }
    });
    await test.step('2. Expected: each centre is linked to the correct group', async () => {
      await cc.openList(app, 'centre');
      await cc.search(app, t);
      const rows = await cc.listRows(app);
      halt(app);
      await app.screenshot('TC_CCM_016');
      expect(rows.find((r) => r.name === east)?.cus_UnderGroupName, `${east} listed under QA_CC_Zone`).toBe(cc.ZONE);
      expect(rows.find((r) => r.name === acc)?.cus_UnderGroupName, `${acc} listed under QA_CC_Department`).toBe(cc.DEPT);
      expect((await cc.centreByName(app, east))?.UnderCostCentreGroupLinkID, `${east} saved under QA_CC_Zone`).toBe(ids[cc.ZONE]);
      expect((await cc.centreByName(app, acc))?.UnderCostCentreGroupLinkID, `${acc} saved under QA_CC_Department`).toBe(ids[cc.DEPT]);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'centre', east);
      await cc.deleteRecord(app, 'centre', acc);
      await os.home(app);
    });
  }
});
