# TRACES '27 — Organiser Content & Data Guide (`CONTENT_GUIDE.md`)

Guide for **Shristhi Cultural Association** coordinators to manage events, schedules, announcements, coordinators, and results **without editing source code**.

---

## 1. Logging Into the Admin Console (`/admin`)
1. Confirm your institutional email has been added to `ADMIN_ALLOWLIST_EMAILS` in Vercel and assigned an active role in `admin_users` (`super_admin`, `coordinator`, `registration_staff`, or `judge`).
2. Visit `/login` and sign in with email + password.
3. On first login at `/admin`, scan the TOTP QR code with Google Authenticator / Authy (`AdminMfaSetupCard`) to activate mandatory 2FA.

---

## 2. Managing Events, Venues & Schedules
- **Editing an Existing Event**:
  - In `/admin` -> **Event Management**, pick the competition, update `Time Display`, `Venue`, `Registration Status` (`registration_open`, `registration_closed`, `check_in_open`, `event_ongoing`, `completed`, `results_published`), or `Max Participants`.
  - Saving immediately updates Postgres and triggers Next.js `revalidatePath` so `/`, `/events`, `/events/[slug]`, `/schedule`, and `/explore` reflect changes cleanly.
- **Draft Import Queue (`/api/admin/events/import`)**:
  - Paste CSV rows (`slug,categorySlug,title,description`) under **Draft Event Import** inside `/admin` -> `Operations`. Imported rows save as `is_published = false` drafts until explicitly reviewed and published by a `super_admin`.

---

## 3. Publishing Homepage & Live-Mode Announcements
1. In `/admin`, open **Announcements Composer**.
2. Enter Title, Body, Severity (`info` / `warning` / `urgent`), and Audience (`all` / `college` / `event` / `coordinators`).
3. Click **Publish Notice**. Published announcements appear automatically on `/` (including the Event-Day Live Ticker when active on 23–24 Jan 2027).

---

## 4. Importing Staff Coordinators (Google Form 5 CSV)
1. Export the official **Google Form 5** responses as CSV with columns `name,designation,department,photoUrl`.
2. In `/admin` -> **Staff Coordinator CSV Import**, paste the CSV and click **Stage Unpublished Drafts**.
3. Only the four whitelisted columns are stored (`is_public = false` by default). Verify spelling and organiser consent, then click **Publish to `/team`** per entry.

---

## 5. Legacy Google Form Cutoff & Grandfathering Import (`entitlement='all_events'`)
1. Freeze the Google Form and set `PRICING_CUTOVER_AT` in Vercel.
2. Export final responses CSV and open `/admin` -> **Legacy Google Form Import**.
3. Run **Dry-Run Preview** to inspect deduplication on `(mobile, dob, name)`.
4. Click **Commit Import** -> each legacy entrant receives a permanent `TRACESTONE_27_XXXXXXXX` ID with `entitlement = 'all_events'` (no extra ₹79/event fee).
5. Download the **ID Delivery List CSV** (`/api/admin/id-delivery`) to share assigned IDs with participants.

---

## 6. Entering Competition Results & Updating the Leaderboard
1. In `/admin`, open **Results & Points**:
   - First configure **Points Config** (`points_config`, defaults: 1st = `10`, 2nd = `7`, 3rd = `5`, Special Mention = `2`).
   - Select Event, Winner/Team Name, Approved College, and Position.
   - Toggle **Published** (`published = true`) only after judge sign-off.
2. Publishing automatically appends an entry to `points_ledger`, updates `/leaderboard` + rank snapshots, and awards points once per winning college team.
3. To correct or retract a published result, unpublish it — the ledger appends a compensating negative entry rather than mutating historical rows.

---

## 7. Approving Pending Colleges & Merging Duplicates
- When a registrant selects `"Other"` college at `/register`, it enters as `status = 'pending'`.
- In `/admin` -> **College Management**, click **Approve** to display it on `/register` and `/leaderboard`, or choose **Merge Duplicate -> Canonical** to remap aliases safely.

---

## 8. Reviewing DPDP Deletion Requests (`/admin`)
- Under **DPDP Act 2023 Retention & Deletion Queue**, review participant-submitted erasure requests (`pending`), click **Approve** or **Redact PII Now** (anonymises name/phone/DOB/email cleanly while logging to `audit_log`).
