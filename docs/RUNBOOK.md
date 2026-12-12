# TRACES '27 — Operations & Event-Day Runbook (`RUNBOOK.md`)

**Target Festival Window:** 23 & 24 January 2027 (`Asia/Kolkata`, IST)  
**Institution:** Thiagarajar College of Engineering (TCE), Madurai  
**Organiser:** Shristhi Cultural Association

---

## 1. Hosting & Free-Tier Advisory (Pre-Launch Critical Check)
Before enabling online payment collection (`ENABLE_NEW_REGISTRATION=true`, `ENABLE_PAYMENTS=true`) and high-concurrency fest traffic:
1. **Vercel Plan Warning**: **Vercel Hobby (free tier) strictly prohibits commercial/paid transactions** (`₹531` / `₹79` Razorpay collection). Upgrade the Vercel team/project to **Vercel Pro** before activating live payments or opening public checkout.
2. **Database Hosting Note**: If migrating to Supabase free tier, note that **Supabase Free pauses projects after 7 days of inactivity** and limits concurrent connections. Either keep the provisioned **Neon Postgres** (paired with `DATABASE_URL` connection pooling) on a paid tier with point-in-time recovery, or upgrade Supabase to Pro prior to December/January peak traffic.
3. **Uptime Monitoring**: Point external uptime monitor (BetterStack / Checkly / UptimeRobot) at **`GET /api/health`** (`200 OK` when Postgres is reachable; `503 degraded` otherwise, `Cache-Control: no-store`) on 60-second intervals, alerting on 2 consecutive non-200 checks.

---

## 2. Database Backups & Disaster Recovery
Run scheduled logical snapshots daily during registration (`Dec 2026 – Jan 2027`) and hourly during fest days:

```bash
# 1. Create compressed backup in .backups/traces-backup-<ISO>.json.gz
npm run db:backup

# 2. Verify archive integrity without modifying DB
node scripts/db-restore.mjs .backups/traces-backup-<timestamp>.json.gz

# 3. Transactional idempotent restore onto target DB
DATABASE_URL="..." node scripts/db-restore.mjs .backups/traces-backup-<timestamp>.json.gz --restore
```
- **Store encrypted copies off-machine** (restricted Google Drive / S3 private bucket — never commit `.backups/` to Git).
- **Schema migrations**: `npm run db:migrate` applies numbered SQL files in `drizzle/` idempotently.

---

## 3. Emergency Controls & Maintenance Switch
- **Site-Wide Maintenance Screen (`MAINTENANCE_MODE=true`)**:
  - Set `MAINTENANCE_MODE=true` in Vercel Environment Variables and trigger an instant redeploy/rollout if maintenance is required. Every public route renders `MaintenanceScreen` cleanly with helpline contact details (`+91 90032 14100`, `tracescultural@gmail.com`).
- **Revert Checkout to Google Form Safely (`ENABLE_NEW_REGISTRATION=false`)**:
  - Flipping `ENABLE_NEW_REGISTRATION=false` immediately redirects Hero/Header/Register CTAs back to `NEXT_PUBLIC_REGISTRATION_URL` without dropping existing DB records or affecting `/lookup`.

---

## 4. Event-Day Gate Check-In Procedure (`/admin/scanner`)
1. **Pre-Shift Roster Cache (06:30 AM IST, Day 1 & Day 2)**:
   - Open `/admin/scanner` on every volunteer gate tablet/phone while connected to Wi-Fi and tap **Sync Offline Roster**.
   - Confirm IndexedDB (`traces_scanner_offline`) reports all confirmed `TRACESTONE_27_XXXXXXXX` and grandfathered `TRACES27-XXXXX` participants cached locally.
2. **Venue Scanning**:
   - Select the active competition or gate checkpoint.
   - Scan participant QR (or type `TRACESTONE_27_...` / `TRACES27-...` manually).
   - Valid outcomes: `VALID` (checks in once), `ALREADY CHECKED-IN` (duplicate prevented), or `INVALID` (not registered / unpaid).
3. **If Venue Wi-Fi or Vercel Drops During Check-In**:
   - Do **not** refresh or close the browser tab on `/admin/scanner`. Continue scanning: `OfflineCheckInQueue` stores scans locally inside IndexedDB.
   - As soon as cellular/Wi-Fi returns, tap **Sync Queued Scans** (`POST /api/scanner/verify`); server idempotency prevents duplicate attendance rows.

---

## 5. Payment Gateway Outage & Razorpay Reconciliation
1. **If Razorpay Checkout Fails Mid-Flow**:
   - 15-minute order capacity holds expire cleanly on uncompleted orders.
   - Never manually promise a confirmed seat until verified in Razorpay Dashboard or `/admin -> Reconciliation`.
2. **If a Participant Claims Money Was Debited But ID Did Not Appear**:
   - Check `POST /api/webhooks/razorpay` delivery logs in Razorpay Dashboard (webhook automatically fulfills paid orders idempotently by `gateway_event_id`).
   - Inside `/admin`, open **Payment Reconciliation** (`GET /api/admin/reconciliation` / `"mismatch"` report) which cross-checks `orders` vs Razorpay `fetchOrderPayments` and surfaces any paid-but-unfulfilled mismatch.
   - Use **ID Delivery Export** (`/api/admin/id-delivery`) for approved offline/WhatsApp helpline broadcasts if email was omitted.

---

## 6. Post-Festival DPDP Retention Purge (90 Days After 24 Jan 2027)
```bash
# Dry-run inspection of expired participants & approved deletion_requests
npm run dpdp:purge

# Commit redaction (executed after 24 Apr 2027 20:00 IST or approved queue items)
node scripts/dpdp-purge.mjs --commit
```
- Audit trail entries (`audit_log`), anonymised payment invoice totals, and college leaderboard points (`points_ledger`) remain intact after PII redaction.
