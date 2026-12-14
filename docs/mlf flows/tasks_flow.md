# Work allotment (tasks) flow (`/tasks`)

## Simple story

1. **Assign:** an admin (or advocate) assigns work to one employee, or to **all staff**. The assignee is notified.
2. **Update:** the assignee moves it through **Pending → In progress / On hold → Completed** and adds progress notes. The creator and checkout approvers are notified.
3. **Check-out gate:** an employee with unfinished work cannot check out. They submit a reason, an admin approves, and then they tap **Check out** again.
4. **Logout:** shows a reminder only and is never blocked.

```mermaid
flowchart TD
  adminAssign["Admin creates allotment"] --> notifyEmp["Notify assignee"]
  notifyEmp --> empUpdate["Assignee updates status/progress"]
  empUpdate --> notifyAdmins["Notify creator + approvers"]
  empUpdate --> completed{"Status completed?"}
  completed -->|yes| completedTab["Completed tab"]
  completed -->|no| checkoutClick["Employee Check Out"]
  checkoutClick --> pendingCheck{"Incomplete work?"}
  pendingCheck -->|no| allowOut["Allow checkout"]
  pendingCheck -->|yes| hasApproval{"Approved request today?"}
  hasApproval -->|yes| allowOut
  hasApproval -->|no| reasonForm["Submit checkout reason"]
  reasonForm --> waitAdmin["Await admin decision"]
  waitAdmin -->|approved| notifyEmp2["Notify employee"]
  notifyEmp2 --> checkoutClick
  waitAdmin -->|rejected| reasonForm
```

---

## Permissions / nav

| Permission | Default roles | Purpose |
|---|---|---|
| `tasks.view` | admin, sub_admin, advocate, staff | Company-wide list + detail |
| `tasks.create` | admin, sub_admin, advocate | Assign work / CSV import |
| `tasks.edit` | admin, sub_admin | Edit, reassign, cancel **any** work |
| `tasks.approve_checkout` | admin, sub_admin | Decide checkout reasons, Reports tab |

**Assignee self-update** needs no `tasks.edit`. On their own work, an assignee can only change the status (pending / in progress / on hold / completed) and add a progress note or remarks. They cannot cancel, reassign, or change the title, dates, or priority.

Clients never see Work allotment.

> Existing databases: run `npx tsx scripts/migrate-task-status.ts --apply` once. It remaps statuses and tightens the stored `tasks.*` role rows. Permissions saved at boot never overwrite existing rows, so this step is needed.

---

## Statuses & fields

| Status | Counts as incomplete? |
|---|---|
| `pending`, `in_progress`, `on_hold` | Yes: Pending tab, checkout gate |
| `completed` | No: sets `completedAt`, needs a completion note |
| `cancelled` | No: editors only |

Legacy `open` maps to `pending` and `done` maps to `completed` (API input + migration script).

Fields: `title`, `description`, `priority` (`low|medium|high`), `startDate`, `dueDate`, `instructions`, `assignee`, `createdBy` (Assigned by), optional `kind` and `caseUnitId`.

**Incomplete work** for the gate means work assigned to the employee, in an incomplete status, and due or worked **today or earlier** (IST). With no dates, it counts from the day it was created.

---

## Actions

| Action | API |
|--------|-----|
| List (tabs/filters) | `GET /api/tasks?tab=all\|pending\|completed&status&mine=1&createdByUnitId&priority&kind&due=overdue\|today&from&to&dateField=created\|completed\|due&sort&q` |
| Assign (one or all staff) | `POST /api/tasks` (`assigneeUnitId` **or** `assignToAllStaff: true`) |
| Detail | `GET /api/tasks/[unitId]` |
| Update / progress | `PATCH /api/tasks/[unitId]` (writes an `OfficeTaskProgress` row on status change or note) |
| History | `GET /api/tasks/[unitId]/progress` |
| Employee report | `GET /api/tasks/summary` (same filters as list) |
| Assignee picker | `GET /api/tasks/assignees` |
| My incomplete work | `GET /api/tasks/pending-response` (+ today's checkout request, `canCheckOut`) |
| Import | `POST /api/tasks/import` (title, workDate, assigneeUnitId, caseUnitId, kind, priority, dueDate, description) |
| Export | `GET /api/exports?type=tasks&…` (same filters as list) |
| Due-soon reminder | `GET /api/cron/task-due-remind` (daily 09:00 IST) |

### Checkout approval (HRMS)

| Action | API |
|---|---|
| Submit reason | `POST /api/hrms/checkout-requests`: `whyIncomplete`, `currentProgress`, `expectedCompletion` |
| List | `GET /api/hrms/checkout-requests`: own for employees, all for approvers (`status=pending\|approved\|rejected\|decided`, `date`, `from`, `to`, `userUnitId`) |
| Decide | `POST /api/hrms/checkout-requests/[unitId]/decide`: `tasks.approve_checkout`, never your own request |
| Check-out | `POST /api/hrms/attendance/check-out` returns `400 CHECKOUT_REASON_REQUIRED` or `CHECKOUT_APPROVAL_PENDING` while gated |

Approval does **not** check the employee out, because check-out needs their GPS location. The approved request is marked `consumedAt` when they check out.

**ID prefixes:** `TSK` (work), `TSP` (progress), `COR` (checkout request).

---

## Notifications

| Event | Recipients |
|---|---|
| Assigned / reassigned | Assignee |
| Status / progress by assignee | Creator + `tasks.approve_checkout` holders (deduped, never the actor) |
| Status changed by someone else | Assignee |
| Due today / tomorrow (cron) | Assignee + creator (once per day per work item) |
| Checkout reason submitted | Approvers |
| Checkout approved / rejected | Employee |

---

## UI

* **Tabs:** All work · Pending · Completed · Reports (editors/approvers).
* **Columns:** Work ID, Title, Assigned by, Assigned to, Assigned date, Due date, Priority, Status, Action.
* **Filters:** Everyone / Assigned to me / Assigned by me, open status, priority, type.
* **Reports:** Employee-wise, Daily completion, Overdue, Checkout history, Assignment history.
* **HRMS:** **Checkout approvals** section for approvers. The reason dialog and "awaiting approval" state appear on Check out.
* **Home:** Work summary card (Total, Pending, In progress, Completed, overdue, pending checkout approvals) and attention items.

---

## Key files

| Layer | Path |
|-------|------|
| Status rules (pure) | [`features/tasks/lib/status.ts`](../../features/tasks/lib/status.ts) |
| List filters | [`features/tasks/server/list-where.ts`](../../features/tasks/server/list-where.ts) |
| Incomplete work | [`features/tasks/server/pending-response.ts`](../../features/tasks/server/pending-response.ts) |
| Checkout gate | [`features/tasks/server/checkout-gate.ts`](../../features/tasks/server/checkout-gate.ts) |
| Notify admins | [`features/tasks/server/notify-admins.ts`](../../features/tasks/server/notify-admins.ts) |
| UI | [`features/tasks/components/`](../../features/tasks/components/), [`features/hrms/components/checkout-*.tsx`](../../features/hrms/components/) |
| API | [`app/api/tasks/`](../../app/api/tasks/), [`app/api/hrms/checkout-requests/`](../../app/api/hrms/checkout-requests/) |
| Migration | [`scripts/migrate-task-status.ts`](../../scripts/migrate-task-status.ts) |

---

## Cross-module links

| Module | Link |
|--------|------|
| [HRMS](./hrms_flow.md) | Check-out gated on incomplete work + approval |
| [Home](./home_flow.md) | Work summary + attention |
| [Day board](./day_board_flow.md) | Unfinished work by date |
| [Activity](./activity_flow.md) | `task.create` / `task.update` / `checkout_request.*` |
