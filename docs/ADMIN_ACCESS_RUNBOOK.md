# Admin Access & Bootstrap Runbook (`TRACES '27`)

This codebase uses **Better Auth** (backed by Neon Postgres `public."user"`, `public.account`, `public.session`, `public.two_factor`) plus `public.admin_users` (`role`, `active`/`is_active`, `mfa_enforced`). Public sign-ups are permanently disabled (`disableSignUp: true`, plus `POST /api/auth/sign-up/*` returns `403`).

## 1. Bootstrapping the First Super Admin (No Passwords in Code/Env)
1. Set `ADMIN_BOOTSTRAP_EMAIL` (and `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`) in `.env.local` or CI shell.
2. Also add the email to `ADMIN_ALLOWLIST_EMAILS` in Vercel Environment Variables if using the env allowlist check.
3. Run:
   ```bash
   node scripts/bootstrap-admin.ts
   ```
4. Open the one-time set-password link printed in stdout (valid for 1 hour) at `/admin/login?mode=reset&token=...` to choose a strong password.

## 2. Adding or Deactivating Staff Without Code Edits
- Sign in as `super_admin` and open `/admin/admins`.
- Add staff by email + role (`staff` or `super_admin`): creates their Better Auth user + active `admin_users` row (`granted_by_user_id` set so no env edit/redeploy is needed) and generates a password-setup link.
- Deactivate/reactivate staff immediately from `/admin/admins` (toggles both `active` and `is_active` and revokes active `session` rows for deactivated users).

## 3. Changing the Admin Gmail / Resetting Password Later
- **Password change / forgot password:** Go to `/admin/login` -> *"Forgot password or first-time setup?"*, enter the admin email, and complete the one-time reset link (requires `RESEND_API_KEY` + `EMAIL_FROM` for email delivery, or run `node scripts/bootstrap-admin.ts` with the updated `ADMIN_BOOTSTRAP_EMAIL` on the operator CLI).
- **Changing the super-admin Gmail:**
  1. Add the new Gmail in `/admin/admins` as `super_admin`, sign in with the new Gmail + set password (+ TOTP if `ADMIN_REQUIRE_MFA=true`).
  2. Update `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_ALLOWLIST_EMAILS` in Vercel if configured, then deactivate the old email in `/admin/admins`.

## 4. Camera Permissions & Session Limits
- `next.config.ts` enforces `Permissions-Policy: camera=()` globally and enables `Permissions-Policy: camera=(self)` strictly on `/admin/:path*`.
- Sessions enforce a 30-minute idle expiration and a 12-hour absolute maximum lifetime from session creation.
