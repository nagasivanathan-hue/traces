# Rollback Notes — Migration `0006_digital_id_card_and_admin.sql`

> **CRITICAL RULE:** Rollback scripts MUST NEVER delete or truncate `public.traces_id_registry`. Even if columns or application views are rolled back, every issued `TR27-XXXXXX` identifier in `traces_id_registry` must remain permanently reserved to prevent ID reuse or impersonation.

## Pre-Migration Safety Snapshot
Always run `npm run db:backup` (writes gzipped snapshot to `.backups/traces-backup-<timestamp>.json.gz`) before running migrations.

## Safe Non-Destructive Rollback Steps (Preserve Registry Rows)
If application changes from Phase 1+ need to be reverted temporarily:
1. Revert application deployment to the previous commit (`master`), which ignores the newly added nullable/defaulted columns and tables.
2. Only if strictly required to remove triggers/constraints (while keeping `traces_id_registry` intact):
   ```sql
   DROP TRIGGER IF EXISTS trg_participants_issue_qr_token ON public.participants;
   DROP TRIGGER IF EXISTS trg_participants_assign_traces_id ON public.participants;
   DROP TRIGGER IF EXISTS trg_participants_immutable_traces_id ON public.participants;
   DROP TRIGGER IF EXISTS trg_sync_admin_users_active ON public.admin_users;
   ```
3. **Do NOT** run `DROP TABLE public.traces_id_registry` or `DELETE FROM public.traces_id_registry`.
4. To restore data from a logical backup snapshot if needed:
   `node scripts/db-restore.mjs <backup-file.json.gz>`
