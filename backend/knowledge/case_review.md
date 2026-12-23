# Test case review against the knowledge base

Date: 2026-12-03. Scope: `test-cases/trades/*.yaml` (9 files, 1,938 cases: 315 with a `verification` block, 1,623 drafts). No test case was edited. The suggested changes below are for a QA or an admin to apply.

## How the cases were checked
1. Every `wait_text` / `assert_text` value and every quoted message in `expected` was compared with the 124 knowledge messages (fuzzy match, then read by hand). The runner ignores capitals and trailing punctuation (`step_runner.py:1688-1699`), so only differences in **wording** are listed.
2. Every `set_setting` / `assert_setting` / `ensure_setting` value, and every `Settings: X = Y` precondition, was compared with the Control Room catalogue (options, and the value the QA company used by the case has).
3. Features that need a Control Room setting were checked: Sale Challan, Quotation, Counter Sale, Free column / schemes, doctor/patient/prescription, weighing scale, Sale Return, Transport, Daily Cashbook, TDS, Multi Unit, Barcode Management, back/future date and Mode of Payment. The check asks whether the case states or sets that setting.
4. Setting-default claims ("seeds", "defaults to") were checked against the registry defaults in `control_room.yaml` / `trades.yaml`. All 29 such cases agree.
5. The `verification.notes` of verified cases were read for places where the app was seen to differ from the case text.

---

## Confirmed disagreements (32 cases)

### common_masters_admin.yaml
| Case | What is wrong | Knowledge (source) | Suggested change |
|---|---|---|---|
| TC_CMAS_231 | The expected alert is `Changes in control room setting, the page needs to refresh` | `control_room.yaml` > Control Room > messages: `Changes in control room setting, page need to refresh` (careportal 308006, 304694, 306258; seen on screen in TC_CSAL_016 / TC_GARM_085) | Change expected to `'Save Changes ?' then 'Changes in control room setting, page need to refresh'` |

### common_purchase_stock.yaml
| Case | What is wrong | Knowledge (source) | Suggested change |
|---|---|---|---|
| TC_CPUR_127 | The expected alert is `Changes in Control Room Setting, Page Needs to be Refresh` | Same as TC_CMAS_231 | Change it to `Changes in control room setting, page need to refresh` |
| TC_CPUR_004 | The title quotes `'Bill No already exists'` | `purchase.yaml` > Purchase Bill > messages: `<no.>Already Exists ForPurchaseBill`, shown on Enter in Invoice No. (verified run of this case, MBC-12557) | Title: "Same supplier + same Invoice No. alerts '<no.> Already Exists ForPurchaseBill' when the number is entered" |
| TC_CPUR_046 | The precondition says `Indicate if Item Repeated in Bill = Yes`, but there is no "Yes" option | `control_room.yaml` catalogue: options `Ask Forcefully`, `Indicate`, `No` (registry 223, lookup 1156) | Set `Indicate if Item Repeated in Bill = Indicate` (and a second run with `Ask Forcefully`). Record the text shown on screen |

### common_sale.yaml
| Case | What is wrong | Knowledge (source) | Suggested change |
|---|---|---|---|
| TC_CSAL_002 | The title says the app shows `'Date is not matching with Financial Year!'`. The steps (verified) wait for a different text | `sale.yaml` > Sale Bill > messages: `Invalid Entry Date ! Date Should Be Between Financial Year.` (AlertMsg.InvalidFinancial). It shows only after the back/future-date checks pass | Title: "Bill date outside the financial year is rejected ('Invalid Entry Date ! Date Should Be Between Financial Year.')" |
| TC_CSAL_095 | `assert_setting Sale Challan = Yes` in **QA Billing General** without any step that sets it. The precondition says the verifier set it by hand | `control_room.yaml` catalogue `select#ddl502` Sale Challan: QA billing_general = **No** (the product default for 3 is T, but the QA value is No) | Add `set_setting Sale Challan = Yes` before the assert and an `always` restore `Sale Challan = No`, as TC_CSAL_078 does |

### trade_chemist_pharma.yaml
| Case | What is wrong | Knowledge (source) | Suggested change |
|---|---|---|---|
| TC_CHEM_110 | The precondition value `Rates Pick from Item Master or Batch = Item Master (1)` is not an option on the screen | `control_room.yaml` settings 160 + catalogue: options `Batchwise`, `ItemWise`, `No` (stored 0/1) | `Rates Pick from Item Master or Batch = ItemWise` |

### trade_grocery_billing.yaml
| Case | What is wrong | Knowledge (source) | Suggested change |
|---|---|---|---|
| TC_GRBI_017 | The precondition uses **CR 75** "Indicate when enter rate 0 while billing". The expected text is `'Do you want to continue with 0 Rate?'` | registry:setting:75 has status NOT FOUND (no Angular reader). The live setting is **233 "Indicate if Billing Rate is Zero"** (0 Indicate on item and bill, 1 Indicate on item (default), 2 No), read by the purchase editor (`purchase.yaml` settings 233, rule "zero rate: confirm when CR 233 = 0"). Texts: item `Are you sure you want to go with 0 rate?` (`sale.yaml`, seen on screen), save `<n> items has rate value 0. Accept?` (`purchase.yaml`) | Precondition: `Indicate if Billing Rate is Zero (CR 233) = Indicate On Item and Bill`. Expected: the item-level confirmation `Are you sure you want to go with 0 rate?` and on save `1 items has rate value 0. Accept?` (confirm the purchase wording on the first run) |
| TC_GRBI_047 | The title quotes `'Do you want to continue with 0 Rate?'`. The verified run shows another text | `sale.yaml` messages: `Are you sure you want to go with 0 rate?` (verified run of this case, 2026-11-19) | Title: "Zero sale rate asks 'Are you sure you want to go with 0 rate?' on Enter" |
| TC_GRBI_021 | Expected `'Date not matched with your Computer Date'` | `sale.yaml` messages: `Date is not matching with your Computer Date` (global.ts:19041, shared AlertMsg; seen on screen in TC_CSAL_001). Out-of-FY date: `Invalid Entry Date ! Date Should Be Between Financial Year.` | Use the two exact texts. The computer-date message is a toast and does not block |
| TC_GRBI_042 | The title and expected list `Product, Packing, M.R.P, Qty, Rate, Disc %, Amount` | `sale.yaml` known_issues (from this case's verified run): the grid is `Product, Packing, M.R.P, Qty, M.R.P, Amount, Action`. The rate column is headed **M.R.P** and there is no Disc % column; Free is hidden because 188 = No | Expected: the columns as seen. Keep "no Free column". Add a separate check for whether the second "M.R.P" header is a defect |
| TC_GRBI_051 | Expected `Rate = 100.00 (Rate-A)` for a credit party in QA Grocery | `control_room.yaml` catalogue `select#ddl4113` Default Billing Rate: QA grocery = **M.R.P.**; `sale.yaml` 4113: Grocery = 3 M.R.P. The verified runs (2026-11-19, twice) billed at 120.00 (M.R.P) | Expected `Rate = 120.00 (M.R.P., from Default Billing Rate)`. To keep the Rate-A branch, give QA_Party_Debtor its own sale rate first and say so in the preconditions |
| TC_GRBI_225 | The precondition `Indicate If Billing Rate Is Zero = Yes` (Counter Sale tab) is not an option | Lookup 1163 / setting 233 (rows 3015/3043/3080/3104…): `Indicate On Item and Bill`, `Indicate On Item`, `No` | `= Indicate On Item` (or `Indicate On Item and Bill`) |
| TC_GRBI_256 | The expected alert is `Changes in control room, page needs to refresh` | Same as TC_CMAS_231 | `Changes in control room setting, page need to refresh` |
| TC_GRBI_034 | The precondition value is `= F` | Catalogue `Billing rate greater then M.R.P on purchase` (4163): options `No`, `Yes` | `= No` |
| TC_GRBI_038 | The precondition value is `= T` | Same | `= Yes` |

**Grocery/Billing scheme cases.** These need a setting that they do not state (16 cases): TC_GRBI_309, 313, 330, 339, 340, 346, 350, 352, 353, 354, 355, 356, 365, 367, 368, 369.
- **What is wrong:** each case uses the Sales Promotions scheme master or scheme free quantity in a Grocery/Billing sale bill. None of them states that Sales Promotions is on, or that the Free column is shown.
- **Knowledge:** `control_room.yaml` 4161 says Sales Promotions shows the Free and Discount 1 columns in Sale Bill whatever 188/33/208 say. 188 says the automatic free scheme needs it. The catalogue `select#ddl4161` and `select#ddl3019` show both as **No** in qa_grocery, qa_gst_grocery, qa_billing_general and qa_gst_billing_general. TC_GRBI_317 does state `Sales Promotions = Yes`.
- **Suggested change:** add `Settings: Control Room > Sales Promotions = Yes (backup/restore)` to each case. Where the free quantity must be visible in the bill, also add `Free Quantity Required in Sale = Yes`.

---

## Suspect (not confirmed; check on screen before changing)
- **TC_CSAL_106, TC_CSAL_130, TC_GRBI_058** use settings by S.No. label (`341`, `338`, `318`). The catalogue has 242 rows labelled only `#N`. The S.No. changes when rows are added. Prefer the real label: `Billing rate greater then M.R.P on sale` (4124) for TC_GRBI_058, `Manual Return Allow In Sale` (4444) for TC_CSAL_106. Otherwise the element id (`select#ddl4124`).
- **TC_GRBI_128** (`Barcode Required = mrp wise`) and **TC_GRBI_089**: the catalogue lists only Master wise / Batch wise / Multiple / No / Parameter wise / Serial wise. A grocery-only label "mrp wise" is not confirmed.
- **Grocery scheme menu.** `trades.yaml` has Scheme Master (menu 460260837) only for business types 3 and 13 (GetTradeWiseMenus). If that holds, the scheme cases above cannot run in QA Grocery and belong in QA Billing General.
- **TC_CPUR_043, TC_CHEM_121, TC_GRBI_035, TC_GRBI_036, TC_GRBI_037** expect `M.R.P should be greater than or equal to Rate A/Rate B/Cost.` and `Rate A should be greater than or equal to Cost.`. Only the `Pur. Rate` form is in the knowledge (`purchase.yaml`). The other rate names are probably the same template, but this is not confirmed.
- **TC_CSAL_115, TC_GRBI_215** (Counter Sale merge in QA Garment): the Control Room shows Counter Sale = No and it cannot be set, but the screen works. The case does not state the 4103 precondition (`sale.yaml` known issue). TC_CSAL_116 / TC_CSAL_053 / TC_GRBI_065 are marked not applicable for the same kind of reason (4103 in Mobile Trade, 4584 missing in QA GST Grocery).
- **TC_CSAL_107** expects 4444 Manual Return Allow In Sale = Yes only in Computer Hardware. QA Mobile Trade has no such row, so the label may differ.
- **TC_GRBI_071** expects `'Enter the Password'` for MRP Reverse. No knowledge source has this text.
- **TC_GARM_033 to TC_GARM_113 (barcode cases)** and **TC_MCAU_101/102** rely on Barcode Management = Yes (garment default T, QA garment Yes) and Barcode Required, but do not state them. They are correct for QA Garment but would fail in another trade.
- **TC_CHEM_123** needs `ensure_setting Calculation Type in Sale = Inclusive` because QA GST Chemist is **Exclusive**, although the product default for 5 is Inclusive. The case already handles this. Any other chemist case that assumes Inclusive without setting it is at risk.

---

## Important behaviours no case covers yet (top 50)

Each line was checked by searching all nine case files for its key words and messages, with no match or only an unrelated one. The source is the knowledge file, under `test_ideas` / `rules` / `messages`.

### Common: Control Room and settings
1. One field shown on several rows (for example Calculation Type in Sale under Sale Order, Sale Challan and Sale Bill, ddl3022/3050/3071) is one value. Change it on one row and check the others (`control_room.yaml`; also 188, 223, 233, 140, 286).
2. The settings popup on a transaction and the Control Room screen show the same value both ways (MBC-4423; `control_room.yaml`).
3. Esc without a change closes with no "Save Changes" alert. Esc, then No, does not save (re-read the value; `control_room.yaml`).
4. A plan without the feature: setting its Yes/No row to Yes falls back to No and opens the upgrade window (`control_room.yaml`).
5. An old bill keeps the discount/scheme settings it was saved with after the settings change; a new bill uses the new ones (CFG-25, MBC-7342).
6. `Marg to Marg Import Disable in Control Room Setting !` when Marg-to-Marg import is off (`control_room.yaml` messages).

### Common: Sale
7. E-invoice bill delete/cancel guards: `Please activate EInvoice from control room`, `Please enter company GSTIN No.`, `Please enter party GSTIN No.`, `Please enter EInvoice User Name and Password` (`sale.yaml`).
8. Half scheme lowers the free threshold to quantity >= scheme1/2 and does not halve the free quantity (`sale.yaml` rules).
9. Two bill discounts combine as 1-(1-d1)(1-d2), and the bill discount is spread to every line's taxable value (`sale.yaml`).
10. Save throttling: BillSales/Save allows 10 requests per 30 s. Fast repeated saves must not create duplicates or lose a bill (`sale.yaml`).
11. Sale RateDiff Credit/Debit Note (`/sale/salediffcreditnote`, `/sale/salediffdebitnote`) has no case.

### Common: Purchase
12. Purchase Draft: type, close, then reopen from Purchase Drafts. Expect `Draft will be deleted`; deleting a hold bill asks `Are your sure to delete hold bill data ?` (`purchase.yaml`).
13. Purchase Return Debit Note save toast `Purchase Return Debit Note Saved successfully` (`purchase.yaml`).
14. Deleting a debit note made against a bill does not ask for a batch (MBC-14475).
15. A Purchase Order locked for approval (4399) cannot be loaded into a bill until Approved; `Before approval you can not do any action` (`purchase.yaml`).
16. Price Diff. Purchase Credit Note / Debit Note (`/purchase/purchasediffcreditnote`, `…debitnote`).
17. PDF/Excel purchase import with the party chosen first keeps that party (`purchase.yaml` test idea).

### Common: Inventory and masters
18. Conversion One To Many / Many To One (`/purchase/onetomany`, `/purchase/manytoone`): stock moves from the source item to the targets (`inventory.yaml`).
19. Deleting an item frees its barcode for a new item (known bug; `inventory.yaml`).
20. Duplicate item rules: the same Product + Packing is refused with `Duplicate Product Exist`; with Packing missing, `Packing is required for duplicate product names` (`inventory.yaml`).
21. `Item is being used, you can't delete!` when deleting an item used in a bill (`inventory.yaml`).
22. `Barcode already exists!` / `Duplicate Barcode Found!` on Create Item (`inventory.yaml`).
23. HSN master: `HSN Code is required.` and `HSN code [<code>] already exists.` (`inventory.yaml`).
24. Unit master: `Unit Name can not contain special character`; a name over 10 characters is refused (`masters_admin.yaml`, `inventory.yaml`).
25. Rack: the same rack name in the same store is refused, and allowed in another store (`inventory.yaml`).
26. Store: the maximum store count blocks a new store (`inventory.yaml`).
27. Empty Product + F10 does not call item/Save and marks Product as invalid (`inventory.yaml`).

### Common: Accounts and GST
28. Ledger with a GSTIN shorter than 15 characters gives `Invalid GSTNo` (`accounts.yaml`).
29. Deleting a voucher reverses outstanding and frees the cheque; a cleared PDC or cheque cannot be deleted (`accounts.yaml`).
30. E-Way Bill report: selecting a sale bill and a purchase return together gives `Select either sale bills or purchase return bills, not both.` (`gst_reports.yaml`).
31. E-Invoice report: Show with no type ticked gives `Please Select Any One !!!`; cancelling an e-invoice gives `E Invoice Cancled` (`gst_reports.yaml`).
32. Export of an empty report gives `Exporting data not found !` (`gst_reports.yaml`).
33. E-Way Bill report with a custom range before the FY start clears the grid with a financial-year alert (`gst_reports.yaml`).
34. Cess: % cess plus a fixed per-unit cess (cessper2 x qty), only on sale-side documents (`gst_reports.yaml`).
35. A composition company (CompanyType 1) charges no GST on sale and is reported in GSTR-4/9A, not GSTR-1 (`gst_reports.yaml`).

### Common: Admin
36. Sign-in: `Invalid OTP.`, `Please Enter Mobile No. Or Email Id`, `Please Enter Password`, `Wrong captcha number.` (`masters_admin.yaml`).
37. A role in use cannot be deleted (`Selected role can't be deletable, it's used by N user's`); predefined roles cannot be edited (`Sorry, Pre-defined roles can't be deletable or editable, clone the role instead`) (`masters_admin.yaml`).
38. Invite User limit `Allowed 2 users only`; a deactivated user cannot sign in (`masters_admin.yaml`).
39. Creating a financial year in a branch is refused with `Access Denied.`; overlapping dates are refused (`masters_admin.yaml`).
40. Merge Master: a predefined ledger as the source is refused (`Pre-defined ledger can't be Selected In From`); the same item on both sides is refused (`Same item name cannot be selected.`); after a merge the target balance is the sum of both (`masters_admin.yaml`).
41. Data Backup: `You will receive a backup download mail in 30 minutes` and a history row with a download link (`masters_admin.yaml`).
42. Sale save guards for batch and store: `Batch Required.` for a batch item without a batch, and `Store not selected` in a multi-store company (`trades.yaml` > Sale Bill (trade modes) > messages).

### Trade: Chemist / Pharma Distribution
43. Doctor F8 shortcut in the Sale Bill and Specialization / Disease masters (`/chemist/specialization`, `/chemist/disease`) (`trades.yaml`).
44. Near-expiry handling (setting 70): 1 = confirm, 2 = ban. The Profiler comment says otherwise; test both values (`trades.yaml` known issue).

### Trade: Garment / Mobile / Computer / Automobile
45. Mobile Trade: what keeps Parameters wise Inventory locked on, i.e. trying to set it to No (`trades.yaml` gap).
46. Computer Hardware: warranty fields at sale and on the printed bill after Serial Wise is enabled (`trades.yaml` gap).
47. Automobile: the Multi Unit Required In Sale product default is T, but QA Automobile is No. Test a new Automobile company for the default and the unit picker (`control_room.yaml`, 2303).

### Trade: Grocery / Billing
48. Weighing scale (4332 = T) in POS through the agent: currently only "blocked" (TC_GRBI_097). Needs a simulated agent response (`trades.yaml`).
49. Billing [General] defaults: back/future date billing 4200/4201/4513/4514 = T in a new Billing company, while every QA company is No (`purchase.yaml`, `sale.yaml`).
50. Grocery: 116 Expiry Date Required and 160 Rate Pick = 0 come from migrations (v1), not from ProfileString. Check them on a newly created Grocery company (`control_room.yaml` 116/160).

---

## Counts
- Confirmed disagreements: **32 cases**. 16 are wording or field/value errors in 16 cases. The other 16 are grocery/billing scheme cases that do not state the Sales Promotions setting.
- Suspects: **10 groups** (about 30 cases).
- Uncovered behaviours listed: **50**.
- Contradictions between knowledge files fixed: **13** (see `knowledge/INDEX.md`).
