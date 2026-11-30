# Student profile setup (manual)

The app changes are on the experimental branch only. Nothing in this guide has been run or deployed.

## 1. Database
1. Open Supabase Dashboard → SQL Editor.
2. Review and run `sql/student_profiles_setup.sql`.
3. Confirm the new `student_profiles` table and `student-avatars` public bucket exist.

The SQL adds a separate profile table and RPCs. It does not alter the existing `members` columns or device-token table.

## 2. Deploy the avatar Edge Function
1. Install/use the Supabase CLI and link the existing project.
2. Ensure the project secrets `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are available to Edge Functions. The service-role key must remain server-side and must never be placed in browser JavaScript.
3. From the repository root, deploy:
   `supabase functions deploy student-avatar --no-verify-jwt`
4. The function validates the existing device token against `member_tokens`, accepts only JPEG/PNG/WEBP, and enforces a 1 MB final upload limit.

The included `supabase/config.toml` sets `verify_jwt = false` because this app has no Supabase Auth session. The function performs its own per-device token verification.

## 3. Experimental app test
After the SQL and Edge Function are deployed to a test project (not the production project), test:
- Save a short bio.
- Upload a photo and confirm it is resized to a maximum 480 px edge and WebP where supported.
- Confirm the avatar appears in the camp participant list and study leaderboard.
- Change the student nickname and confirm the profile follows the renamed identity.

## Safety notes
- Do not create public anonymous INSERT/UPDATE/DELETE policies for profiles or Storage.
- Do not expose the service-role key.
- The public avatar bucket means anyone can view profile pictures; do not upload sensitive images.
- This setup has not been runtime-tested against the live Supabase project.
