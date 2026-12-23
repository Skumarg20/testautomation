// TC_GARM_001: Garment company seeds Barcode Required = Parameter wise (other trades seed No)
// Source YAML: test-cases/trades/trade_garment.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:garment, settings, defaults, hand-written, not-run-yet
// Preconditions:
//   - Settings: read only. Control Room > search 'Barcode Required' in a Garment company and in a Billing [General] company
//   - KB: registry:setting:103 (base 3^^^^F^^, byBusinessType 8 = 4^^^^T^^, migration v17.0/v17.4); 09-inventory-barcode-batch-serial.md 2.1 (option list 0 Master wise, 1 Batch wise, 2 Multiple, 3 No, 4 Parameter wise, 5 Serial wise); business-type-matrix.md part-2
//   - Note: the live garment company GANE29 showed 'Batch wise' (spec barcode-generation-scanning.md) - it was changed after creation; test on a fresh garment company
//   - Read only, on the QA companies of the two trades (their values after the library puts the QA baseline back); a freshly created company would be the strict seed check and is not allowed here
// Expected:
//   - Garment: Barcode Required = Parameter wise; Billing [General]: Barcode Required = No
// Sources: backend/knowledge/control_room.yaml settings_catalogue Barcode Required (qa gst_garment Parameter wise, gst_billing_general No); registry:setting:103
import { test, expect } from '../../lib/fixtures';

test('Barcode Required by trade → QA GST Garment: Control Room Barcode Required = Parameter wise → QA GST Billing General: Barcode Required = No', { tag: ['@TC_GARM_001', '@p1', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_001', createsData: false });
  await app.useCompany('QA GST Garment');
  await app.assertSetting('Barcode Required = Parameter wise');
  await app.useCompany('QA GST Billing General', { noBaseline: true });
  await app.assertSetting('Barcode Required = No');
});
