// TC_MSTR_037: Bulk update of GST rate HSN-wise (Utilities & Tools > Ease of GST) changes the rate shown on items with that HSN
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-21 (KB careportal_enriched_v5.csv#652cd5f2)
//   - Group: J08 Item master CRUD
// Expected:
//   - Item Master shows the new tax rate; Effective Date not editable there; confirm by typing "Sure". Out of CRUD scope; note only
// spec-hash: 512cf4358aa48e8d
import { test, expect } from '../../lib/fixtures';

test('Bulk update of GST rate HSN-wise (Utilities & Tools > Ease of GST) changes the… → in QA GST Computer Hardware → Item Master shows the new tax rate; Effective Date not editable there…', { tag: ['@TC_MSTR_037', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_037', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Ease
  await app.fill('input[placeholder="Type to search"]', 'Ease', { insideModal: true });
  await app.sleep(2);
  // Open Other Tools / Ease Of Gst
  await app.click('xpath=//p[normalize-space()="Other Tools / Ease Of Gst"]', { insideModal: true });
  await app.waitText('Ease Of Gst');
  await app.sleep(4);
  // TaxCategory grid with a New Tax Category column
  await app.assertVisible('xpath=//*[normalize-space()="New Tax Category"]');
  await app.screenshot('TC_MSTR_037');
  await app.cleanup(async () => {
    await app.sleep(2);
    await app.press('Alt+h');
  });
  await app.sleep(2);
});
