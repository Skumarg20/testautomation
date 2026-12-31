// TC_MSTR_041: Item create/list/update/delete via API   (P2; scenario IM-25)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 481 (Priyanka Dixit): remark
//   "Under DB testing".
// The DevTools Network tab of the sheet is the page's own responses, recorded by the spec (item/... calls and the item
// list call): method, URL, status, request body and response body.
// Test data the script makes itself: QA_Api_MSTR041_<time>, Sale Rate 50 on create and 175 on the update (the sheet
// only says "change Sale Rate").
// The list call (live): the sheet names POST item/ListNew (itemmaster.component.ts:4623 in the KB), but opening and
//   searching the Item List on books6 sends no item/ListNew at all (baseline run 30-Dec-2026: only GET item/GetItemCount)
//   - the rows come from POST /greet.GRPCItemListService/GRPCItemList (gRPC-web; PROBE_F1_1 30-Dec-2026: one call when
//   the list opens, one per search). The spec takes whichever list call is sent (item/ListNew or GRPCItemList) and looks
//   for the product name in its body (gRPC-web: binary protobuf or base64 text, both decoded).
// The delete call: the sheet marks it UNVERIFIED (DELETE item/save from the UI, or POST Item/Delete); live (run F1_3,
//   30-Dec-2026) the Delete > Yes sends POST item/Save; any of the three is taken and must answer 200 without error. "The new item id" is taken as any id-like field of the item/Save response with a number above 0.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates, edits and deletes the item.
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_4/anuj/TC_MSTR_041-1 (20:27, QA GST Billing General, login anuj) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as f1 from '../../lib/trackerF1Steps';
import type { Response } from '@playwright/test';

const m8 = f1.m8;
const LIST = /\/item\/listnew|GRPCItemList/i;

type Call = { at: number; method: string; url: string; status: number; req: string; body: string; raw: Buffer };

/** An id-like field (name containing "id") with a number > 0, anywhere in a JSON value. */
function hasId(v: unknown): boolean {
  if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (/id$/i.test(k) && Number(x) > 0) return true;
      if (hasId(x)) return true;
    }
    return false;
  }
  return typeof v === 'number' && v > 0;
}

/** A MargBooks API answer that reports success: {"status":{"status":"1",...,"error":{}}} (live item/Save answer). */
function apiOk(body: string): boolean {
  try {
    const j = JSON.parse(body) as { status?: { status?: unknown; error?: unknown } };
    const st = j.status ?? {};
    const err = st.error;
    return String(st.status) === '1' && (!err || (typeof err === 'object' && Object.keys(err as object).length === 0));
  } catch { return !/error|fail|exception/i.test(body); }
}

/** Does the response body hold `name` (plain JSON / binary protobuf / gRPC-web base64 text)? */
function bodyHas(c: Call, name: string): boolean {
  const want = Buffer.from(name, 'utf-8');
  if (c.raw.includes(want)) return true;
  try { return Buffer.from(c.raw.toString('latin1').replace(/[^A-Za-z0-9+/=]/g, ''), 'base64').includes(want); } catch { return false; }
}

test('Item create/list/update/delete via API → create an item, F10 → POST item/Save 200 with the new id, then POST item/SavePriceList → open the Item List → the list call answers with the new product → F3, Sale Rate 175, F10 → item/Save 200 with 175 in the payload → Delete, Yes → the delete call succeeds → the next list call has no such product',
  { tag: ['@TC_MSTR_041', '@p2', '@masters', '@item-master', '@api'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_041', createsData: true });
  const item = os.freshName('QA_Api_MSTR041');
  const calls: Call[] = [];
  const pending: Promise<void>[] = [];
  const onResponse = (r: Response) => {
    if (!/\/item\//i.test(r.url()) && !LIST.test(r.url())) return;
    pending.push((async () => {
      const raw = await r.body().catch(() => Buffer.alloc(0));
      calls.push({ at: calls.length, method: r.request().method(), url: r.url(), status: r.status(), req: r.request().postData() || '', body: raw.toString('utf-8'), raw });
    })());
  };
  const mark = async () => { await Promise.all(pending); return calls.length; };
  const since = async (n: number) => { await app.page.waitForTimeout(1500); await Promise.all(pending); return calls.slice(n); };
  const brief = (cs: Call[]) => cs.map((c) => `${c.method} ${c.url.replace(/^.*?\/\/[^/]+/, '').split('?')[0]} ${c.status} (${c.raw.length} bytes)`).join(' ; ');
  app.page.on('response', onResponse);

  try {
  await test.step('1. Create an item (mandatory fields) and press F10; find POST item/Save and read status and response', async () => {
    await app.useCompany(os.COMPANY);
    await m8.itemList(app);
    await m8.createForm(app);
    await m8.mandatory(app, item);
    await app.fill('#txtratea', 50, { note: 'Sale Rate 50' });
    const n = await mark();
    await m8.saveNoOpening(app);
    const cs = await since(n);
    await app.note(`calls of the save: ${brief(cs)}`);
    if (!app.failed) {
      const save = cs.findIndex((c) => c.method === 'POST' && /\/item\/save(\?|$)/i.test(c.url));
      expect(save, 'POST item/Save was sent').toBeGreaterThanOrEqual(0);
      // Create: POST item/Save returns 200 and the new item id, followed by POST item/SavePriceList
      expect(cs[save].status, 'item/Save status').toBe(200);
      let json: unknown = null;
      try { json = JSON.parse(cs[save].body); } catch { json = cs[save].body; }
      await app.note(`item/Save answer: ${cs[save].body.slice(0, 300)}`);
      expect(hasId(json), `item/Save response has the new item id: ${cs[save].body.slice(0, 300)}`).toBe(true);
      const price = cs.findIndex((c, i) => i > save && c.method === 'POST' && /\/item\/savepricelist/i.test(c.url));
      expect(price, 'POST item/SavePriceList follows item/Save').toBeGreaterThan(save);
    }
    await m8.leaveItemForm(app);
  });
  await test.step('2. Open the Item List; find the list call (item/ListNew, live GRPCItemList) and check the new item is in the response', async () => {
    const n = await mark();
    await m8.itemList(app, item);
    const cs = await since(n);
    await app.note(`calls of the list: ${brief(cs)}`);
    if (!app.failed) {
      const lists = cs.filter((c) => c.method === 'POST' && LIST.test(c.url));
      expect(lists.length, 'a list call (POST item/ListNew or GRPCItemList) was sent').toBeGreaterThan(0);
      expect(lists.every((c) => c.status === 200), `list call status: ${lists.map((c) => c.status).join(', ')}`).toBe(true);
      // List: the response contains the new product
      expect(lists.some((c) => bodyHas(c, item)), 'a list response contains the new product').toBe(true);
      expect(await m8.rowCount(app, item), `${item} shown in the Item List`).toBe(1);
    }
  });
  await test.step('3. Edit the item (F3, change Sale Rate, F10); find the item/Save request of the update', async () => {
    await m8.openModify(app, item);
    await app.press('Control+a', { target: '#txtratea' });
    await app.fill('#txtratea', 175, { note: 'Sale Rate 175' });
    const n = await mark();
    const read = f1.toasts(app);
    await app.press('F10', { note: 'F10 Update' });
    const said = await f1.said(app, read, /updated successfully|error|fail/i, 8000);
    await app.note(`Update: ${said}`);
    if (!app.failed) expect(said, '"Record updated successfully"').toMatch(/Record updated successfully/i);
    const cs = await since(n);
    await app.note(`calls of the update: ${brief(cs)}`);
    if (!app.failed) {
      const save = cs.find((c) => /\/item\/save(\?|$)/i.test(c.url));
      expect(save, 'item/Save of the update was sent').toBeTruthy();
      // Update: item/Save returns 200 and the payload has the changed rate
      expect(save!.status, 'item/Save (update) status').toBe(200);
      expect(save!.req, 'update payload has the changed rate 175').toMatch(/(?<![\d.])175(\.0+)?(?![\d.])/);
    }
    await m8.leaveItemForm(app);
  });
  await test.step('4. Delete the item (Delete > Yes); find the delete request and its response', async () => {
    await m8.itemList(app, item);
    const n = await mark();
    const del = await f1.deleteAndRead(app, item);
    if (!app.failed) expect(del.said, '"Record deleted successfully"').toMatch(/Record deleted successfully/i);
    const cs = await since(n);
    await app.note(`calls of the delete: ${brief(cs)}`);
    if (!app.failed) {
      // live 30-Dec-2026 (run F1_3): the delete is sent as POST item/Save (the only item call after Yes), not as
      // DELETE item/save or POST Item/Delete; any of the three is taken, and its request body is noted
      const d = cs.find((c) => c.method === 'DELETE' || /\/item\/delete/i.test(c.url)) ?? cs.find((c) => c.method === 'POST' && /\/item\/save(\?|$)/i.test(c.url));
      expect(d, 'the delete request was sent (DELETE item/save, POST Item/Delete or POST item/Save)').toBeTruthy();
      await app.note(`delete call: ${d!.method} ${d!.url.replace(/^.*?\/\/[^/]+/, '')} ${d!.status}; request: ${d!.req.slice(0, 300)}; answer: ${d!.body.slice(0, 300)}`);
      // Delete: the request returns success
      expect(d!.status, 'delete status').toBeGreaterThanOrEqual(200);
      expect(d!.status, 'delete status').toBeLessThan(300);
      expect(apiOk(d!.body), `delete response reports success: ${d!.body.slice(0, 300)}`).toBe(true);
    }
    // ... and the item is absent from the next list call
    const m = await mark();
    await m8.itemList(app, item);
    const after = await since(m);
    await app.note(`calls of the list after the delete: ${brief(after)}`);
    if (!app.failed) {
      const lists = after.filter((c) => LIST.test(c.url));
      expect(lists.length, 'a list call after the delete').toBeGreaterThan(0);
      expect(lists.some((c) => bodyHas(c, item)), 'the deleted item in the next list response').toBe(false);
      expect(await m8.rowCount(app, item), `${item} in the Item List`).toBe(0);
    }
    await app.screenshot('TC_MSTR_041');
  });

  } finally {
  await app.cleanup(async () => {
    app.page.off('response', onResponse);
    await m8.leaveItemForm(app);
    await m8.removeItem(app, item);
    await os.home(app);
  });
  }
});
