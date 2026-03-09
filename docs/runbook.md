# PO Module Implementation Runbook

## Current Status (as of validation)

| Phase | Status |
|---|---|
| Phase 1 — Backend: PO Service | DONE |
| Phase 2 — Backend: PO Routes | DONE — one bug to fix (body schema mismatch) |
| Phase 3 — Frontend: API + Router | DONE |
| Phase 4 — Frontend: PO Pages | DONE |
| Phase 5 — Jest Unit Tests | DONE |
| Phase 6 — Playwright E2E Tests | **REMAINING — no PO spec file exists yet** |

**One known bug before running the UI flow:**
The `POST /api/purchase-orders` Fastify route body schema declares `required: ['vendor', 'lines']` with line fields `pr_line_id`/`qty` (snake_case), but the service and frontend both use camelCase (`vendorName`, `prLineId`, `qtyOrdered`). Fastify enforces `required` by JSON Schema, so PO create requests will be rejected with 400 until the schema block is corrected. Fix this before Checkpoint 1.

---

## Pre-flight

- DB schema and seed data already exist — no migration changes needed.
- `plan.md` section 5 matches the actual DB schema. Use it as reference.
- All PKs are UUID. PO number format: `PO-2026-XXXX`.
- Schema source of truth: `db/migrations/001_init_procurement_mvp.sql`

### Seed Data Reference

| Entity | Key | Status | Notes |
|---|---|---|---|
| PR-2026-0001 | `...1001` | APPROVED | Line 1: 8 open (Bearing), Line 2: 30 open (Gloves) |
| PR-2026-0002 | `...1002` | SUBMITTED | Not eligible for PO |
| PR-2026-0003 | `...1003` | DRAFT | Not eligible for PO |
| PO-2026-0001 | `...3001` | SUBMITTED | 12 Bearings + 20 Gloves allocated |
| GR-2026-0001 | `...6001` | DRAFT | 5 Bearings received (not posted) |

### Key Schema Reminders

- `purchase_orders` header has only `vendor_name` (no date/currency/terms/notes)
- `po_lines` FK is `po_id`, uses `site_code` + `required_date`
- `pr_line_allocations` qty column is `allocated_qty`
- `pr_lines` has denormalized `qty_allocated` — must UPDATE atomically on PO creation
- `po_lines` has denormalized `qty_received` — must UPDATE atomically on GR posting

---

## Phase 1 — Backend: PO Service ✅ DONE

> File: `backend/src/services/purchase-order-service.js`

- [x] `mapHeader(row)` — snake_case to camelCase (`id`, `poNumber`, `status`, `vendorName`, `createdAt`, `updatedAt`)
- [x] `mapLine(row)` — include computed `qtyOpenForGr: qty_ordered - qty_received`
- [x] `createPoNumber(count)` — `PO-2026-XXXX`
- [x] `listPurchaseOrders(db)` — SELECT all, ORDER BY `created_at DESC`
- [x] `getPurchaseOrderById(db, id)` — header + lines, return null if not found
- [x] `getPurchaseOrderOpenLines(db, id)` — lines where `qtyOpenForGr > 0`
- [x] `validateCreatePayload(payload)` — require `vendorName`, `lines[]` each with `prLineId`, `itemCode`, `itemName`, `qtyOrdered > 0`, `uom`, `unitPrice >= 0`, `siteCode`
- [x] `createPurchaseOrder(db, payload)` — transactional:
  - Validate payload
  - For each line: check parent PR is APPROVED
  - For each line: check `qty_allocated + qtyOrdered <= qty_requested` (over-allocation guard)
  - INSERT `purchase_orders` + `po_lines` + `pr_line_allocations`
  - UPDATE `pr_lines SET qty_allocated = qty_allocated + qtyOrdered`
  - Return full PO via `getPurchaseOrderById`
- [x] `submitPurchaseOrder(db, id)` — DRAFT to SUBMITTED only, throw 422 otherwise

## Phase 2 — Backend: PO Routes + Registration ✅ DONE (one bug fix needed)

> File: `backend/src/routes/purchase-order-routes.js`

- [x] `GET /api/purchase-orders` → `{ items }`
- [x] `POST /api/purchase-orders` → 201 + full PO
- [x] `POST /api/purchase-orders/:id/submit` → PO or 404
- [x] `GET /api/purchase-orders/:id` → PO or 404
- [x] `GET /api/purchase-orders/:id/open-lines` → payload or 404
- [x] Error handling: same `error.statusCode` pattern as PR routes
- [ ] **BUG FIX**: Update `POST /api/purchase-orders` Fastify body schema — change `required: ['vendor', 'lines']` to `required: ['vendorName', 'lines']` and rename line properties from `pr_line_id`/`qty` to `prLineId`/`qtyOrdered`/`unitPrice`/`uom`/`siteCode`/`requiredDate` to match the camelCase shape the service and frontend already use

> File: `backend/src/app.js`

- [x] Import and register `purchaseOrderRoutes`

### Checkpoint 1 — Backend API functional

Apply the body schema bug fix first, then verify:

```bash
# Start backend
cd backend && npm run dev

# List POs (should return seed PO-2026-0001)
curl localhost:3000/api/purchase-orders

# Create PO from PR-2026-0001 remaining open lines (vendorName camelCase)
curl -X POST localhost:3000/api/purchase-orders \
  -H 'Content-Type: application/json' \
  -d '{"vendorName":"Acme","lines":[{"prLineId":"...","itemCode":"...","itemName":"...","qtyOrdered":2,"uom":"EA","unitPrice":10,"siteCode":"WH1","requiredDate":"2026-06-01"}]}'

# Confirm over-allocation returns 422
# Confirm submit of new DRAFT PO transitions to SUBMITTED
```

---

## Phase 3 — Frontend: API Client + Router + Nav ✅ DONE

> File: `frontend/src/api.js`

- [x] `listPurchaseOrders()`
- [x] `createPurchaseOrder(payload)`
- [x] `getPurchaseOrder(id)`
- [x] `submitPurchaseOrder(id)`
- [x] `getPurchaseOrderOpenLines(id)` — note: frontend uses `getRequisitionOpenLines` to fetch PR open lines on the create page; PO open lines is also available

> File: `frontend/src/router/index.js`

- [x] `/purchase-orders` → `PurchaseOrderListPage`
- [x] `/purchase-orders/new` → `PurchaseOrderCreatePage`
- [x] `/purchase-orders/:id` → `PurchaseOrderDetailPage`

> File: `frontend/src/App.vue`

- [x] "Purchase Orders" nav link present
- [x] Active state: `route.path.startsWith('/purchase-orders')`

## Phase 4 — Frontend: PO Pages ✅ DONE

> File: `frontend/src/pages/PurchaseOrderListPage.vue`

- [x] Mirror `RequisitionListPage` pattern
- [x] Table columns: PO Number, Vendor, Status, Created At
- [x] Status badges (`.draft`, `.submitted`)
- [x] Row click → detail, page header with back button to `/`

> File: `frontend/src/pages/PurchaseOrderCreatePage.vue`

- [x] `vendorName` input via `PoHeaderForm` component
- [x] Fetches all APPROVED PRs on mount; loads open lines via `getRequisitionOpenLines`
- [x] `LineAllocationTable` component: checkbox selection, qty + unit price inputs per line
- [x] `PoSummary` component: shows selected line count and estimated total
- [x] Submit: builds payload, calls `createPurchaseOrder`, navigates to detail

> File: `frontend/src/pages/PurchaseOrderDetailPage.vue`

- [x] Header card: Vendor, Status badge, Created date
- [x] Lines table: Line, Item Code, Item Name, Qty Ordered, Qty Received, UOM, Unit Price, Site, Source PR + allocated qty
- [x] "Submit PO" button visible only when `status === 'DRAFT'`

### Checkpoint 2 — Full PO UI flow working

Requires the Phase 2 schema bug fix applied and backend + frontend running:

```
Dashboard → PO List → Create PO (from PR-2026-0001 open lines)
→ PO Detail → Submit PO → status shows SUBMITTED
```

---

## Phase 5 — Jest Unit Tests ✅ DONE

> File: `backend/tests/services/purchase-order-service.test.js`

- [x] Configure Jest for ESM: `NODE_OPTIONS=--experimental-vm-modules`
- [x] Test: reject over-allocation (qty exceeds remaining) — 3 cases
- [x] Test: reject invalid status transition (submit non-DRAFT/CANCELLED) — 4 cases
- [x] Test: reject PO from non-APPROVED PR (DRAFT and SUBMITTED) — 2 cases
- [x] Test: valid PO creation succeeds (correct shape + rollback on DB error) — 2 cases
- [x] Test: payload validation (missing vendorName, empty lines, invalid fields) — 8 cases

### Checkpoint 3 — Jest tests pass

```bash
cd backend && npm test
# Expected: 19 tests across 5 describe blocks, all green
```

## Phase 6 — Playwright E2E Tests ⬅ REMAINING WORK

> File: `tests/e2e/po-module.spec.js` — does not exist yet; create it

Model it on `tests/e2e/pr-module.spec.js`. Use seed data: PR-2026-0001 is APPROVED with open lines available.

- [ ] **PO List Page**: navigate to `/purchase-orders`, assert table renders PO-2026-0001 with vendor name and SUBMITTED badge
- [ ] **PO Create Page**: navigate to `/purchase-orders/new`, assert approved PR open lines appear in the allocation table
- [ ] **PO Workflow (full lifecycle)**: create PO from PR-2026-0001 remaining open lines → assert redirect to detail page → click "Submit PO" → assert status badge shows SUBMITTED
- [ ] **Over-allocation rejection**: enter qty exceeding open qty, submit, assert error message is displayed

### Checkpoint 4 — E2E tests pass

```bash
# Requires backend + frontend running and DB seeded
npx playwright test tests/e2e/po-module.spec.js
```

---

## Final Verification

| Check | Command / Action | Status |
|---|---|---|
| Schema bug fix applied | Review route body schema in `purchase-order-routes.js` | **TODO** |
| Backend unit tests | `cd backend && npm test` | All 19 green once env is up |
| Backend API | `curl` all 5 PO endpoints; over-allocation returns 422 | Verify after bug fix |
| UI flow | Dashboard → PO List → Create → Detail → Submit | Verify after bug fix |
| PO E2E tests | `npx playwright test tests/e2e/po-module.spec.js` | **TODO — file must be created** |
| Baseline E2E intact | `npx playwright test tests/e2e/pr-module.spec.js` | No regressions expected |
