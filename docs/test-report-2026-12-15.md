# MLF full-site test report: 15 Dec 2026

**Target:** local dev server `http://127.0.0.1:3000` (branch `psm` @ `2ea9e53`), MongoDB Atlas `psm-softwares/mlf`
**Logged in as:** admin (env `ADMIN_MOBILE`)

## Summary

| Suite | Total | Pass | Fail | Skip | Result |
|---|---|---|---|---|---|
| Unit tests (vitest, 39 files) | 239 | 239 | 0 | 0 | ✅ |
| Production build (`next build`, 101 routes) | 1 | 1 | 0 | 0 | ✅ |
| Full API + flow audit (`scripts/full-audit.ts`) | 170 | 153 | **1** | 16 | ❌ |
| Extra checks (security, pages, uncovered APIs, validation) | 132 | 127 | **1** (+4 invalid\*) | 0 | ❌ |
| TypeScript (`tsc --noEmit`, includes tests) | – | – | **3 errors** | – | ⚠️ |
| ESLint | – | – | **2 errors**, 10 warnings | – | ⚠️ |

\*Extra checks logged 4 more failures, but they were mistakes in the test script, not bugs. `/api/chat/groups`, `/api/court-roster/overrides` and `/api/court-roster/permanent` have no GET handler, so 405 is correct. The other one is an `/api/exports` 429: a rate limit on a repeated logged-out call, and access was still denied.

**1 real functional bug was found. Every other flow tested works.**

---

## ❌ Failed tests / bugs

### BUG-1 (High): Tasks "employee-wise report" crashes with HTTP 500
- **Endpoint:** `GET /api/tasks/summary` (no filter, the admin/editor view). With `?mine=1` it returns 200.
- **File:** `app/api/tasks/summary/route.ts` (the first `prisma.officeTask.groupBy({ by: ["assigneeUnitId", "status"] })`)
- **Root cause:** one of the 32 `OfficeTask` documents has no `assigneeUnitId` field at all (unset, not null). Prisma's MongoDB engine panics when it groups by two fields and one of them is missing (`aggregate.rs:96: called Option::unwrap() on a None value`). Grouping by `assigneeUnitId` alone or `status` alone works, and so does the same two-field groupBy once unset rows are filtered out.
- **Impact:** admins, editors and approvers see an error on the Tasks work-summary report.
- **Suggested fix:** add `{ assigneeUnitId: { isSet: true, not: null } }` to the `where` of both groupBy calls. The loop already skips unassigned rows, so the output does not change. Also find out how an unassigned task was created and whether that should be allowed.

### TS-1 (Low): typecheck errors in a test
- `tests/unit/login-flow.test.ts` lines 13, 19, 24: `TS2540: Cannot assign to 'NODE_ENV' because it is a read-only property`.
- The tests still run. Only `tsc` over the whole project fails, because `next build` doesn't typecheck `tests/`. Fix: use `vi.stubEnv("NODE_ENV", …)` / `vi.unstubAllEnvs()`.

### LINT-1 (Low): ESLint errors
- `app/api/documents/route.ts:23-24`: `caseUnitId` and `clientUnitId` should be `const` (`prefer-const`, auto-fixable).
- 10 warnings: unused vars (`court-roster/route.ts` `jsonFail`, `lib/storage/index.ts` `StoredFile`, `lib/auth/client-scope.ts`, `features/activity/lib/action-labels.ts`), plus an unnecessary `bookAny` dependency in `appointments-page.tsx:200`.

---

## ✅ What passed

**Flow audit (153 pass), per module:** Auth 5, Dashboard 1, Search 1, Locations 1, Courts 5, Advocates 2, Clients 6, Cases 8, Hearings 2, Diary 2, Documents 3 (incl. Cloudinary upload), Accounts 5, Expenses 4, Appointments 5, Availability 2, HRMS 8, Dak 4, Tasks 11 (1 fail, BUG-1), Employees 3, Court roster 2, Activity 1, Permissions 2, Profile 2, Users 1, Notifications 4, Exports 9, Office 1, Cron 1, Portal pages 24.

These flows ran end to end: login → create client → create case → hearing → diary → document upload → payment → expense → appointment → dak entry → task assign/progress/complete → exports → logout.

**Extra checks:**
- **Security, logged out:** all 21 portal pages redirect to `/login`. All 57 GET APIs return 401/403. All 3 cron endpoints reject calls without the secret.
- **Auth:** wrong PIN and a malformed login body get 4xx. `/api/auth/me` returns 401 after logout.
- **Pages, logged in:** 23 pages render with no error markers. This includes `/chat`, `/hearings` and `/login`, which the audit doesn't cover. Unknown case, client and legal slugs show a not-found page.
- **APIs the audit never calls:** chat contacts/threads/unread-count, hearings list, waivers, case/client expense ledgers and cases options all return 200.
- **Validation:** an empty POST to clients, cases, tasks, appointments, dak or chat groups gets 4xx (no 500s). Bad paging params are handled.

## ⏭️ Skipped (by design: would send real SMS or change live data)
OTP send/verify, PIN setup/reset, hearing SMS send, client portal invite (SMS), payment/expense void, appointment → case convert, leave decide/cancel, employee deactivate/reactivate/force-reset-PIN, document delete, notification SSE stream.

## ⚠️ Not covered by any test yet
29 of 115 API routes have no audit coverage. The biggest gaps are **Chat writes** (groups, members, sending messages, mark read), **waiver approve/void**, **appointment confirm**, **court-roster overrides/permanent**, **HRMS checkout-request decide**, **holiday edit**, **employee delete**, **sheet import (`/api/imports/parse-sheet`)**, **profile photo upload**, and cron jobs `appointment-confirm-remind` / `task-due-remind` (only checked to reject calls without the secret). No browser/UI-click testing was done; pages were checked by HTTP status and rendered HTML.

## Performance notes (dev server, remote Atlas)
The slowest responses were 1.2–2.2 s: home `/` 2.2 s, `/api/court-roster/permanent` 1.9 s, `/api/hearings` 1.4 s, the expense ledgers 1.2 s. This is mostly dev mode plus Atlas round-trips, so recheck on a production build before treating it as a problem.

## Test data created in the database
Fixtures: `CLI-00595`, `CSE-00442`, `CSE-00443`, `HRG-00012`, `HRG-00013` (named "E2E Fixture …").
Audit: `CLI-00596`, `CSE-00444`, `PAY-00009`, `DOC-00128` (on Cloudinary), `APT-00028`, `DAK-00024`, `TSK-00032`, `EXP-00004`.
