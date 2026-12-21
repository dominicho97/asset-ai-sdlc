# Multi-user Supabase setup

The `multi-user` branch is at the setup stage for Supabase Postgres and Auth. The [product spec](../../spec.md) describes the current single-user application. Application sign-in and shared records are still outside that baseline.

## Design

The [product spec](../../spec.md) now provides an overview and links to nine area files. All 16 functional requirements were preserved verbatim. [AGENTS.md](../../../AGENTS.md) and the [review policy](../../REVIEW.md) direct readers to the area files affected by each change. Both `npm test` and `npm run check` passed after the split.

### Prompt used

````markdown
### Design

The spec has grown to over 800 lines, so first split it by product area. Your agent then reads only the parts each change needs.

```
Split docs/spec.md by product area. Keep docs/spec.md at the same path as a short summary of the whole product with an index, and move the detail into one file per area in docs/specs/, such as docs/specs/deals.md. Don't change what the spec says, only where it lives. Update AGENTS.md: read docs/spec.md first, then only the area files the current change touches, and keep the files that a change affects up to date in the same change. Update docs/REVIEW.md so its spec checks cover the area files. Don't change any code.
```
````

## Connect to Supabase

1. In the Supabase dashboard, select the development project. The project used for this setup has ref `ypthbfbhlxhetoyzogsl`.
2. Open **Connect**, choose **Session pooler**, and copy its connection string into `DATABASE_URL` in the repository-root `.env`. Replace the password placeholder with the project’s database password. Percent-encode reserved characters in the password, such as `@` as `%40` and `#` as `%23`. Keep the connection string out of Git. [Supabase Postgres connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres)
3. Set `SUPABASE_URL` to `https://ypthbfbhlxhetoyzogsl.supabase.co` and set `SUPABASE_PUBLISHABLE_KEY` to the publishable key from **Settings → API Keys** for the same project.
4. Under **Authentication → Sign In / Providers**, confirm that **Allow new users to sign up** is off.

## Verify the connection

From the repository root, run the local checker:

```powershell
uv run .\check_supabase.py
```

The checker now looks for `.env` next to the script. It checks that the pooler URL and Auth URL point to the same project, attempts a Postgres connection with `SELECT 1`, and checks whether Auth accepts the publishable key and disables sign-ups.

In the latest recorded run, both URLs matched the project, Auth accepted the publishable key, and sign-ups were off. Postgres refused the password. Check the password and its URL encoding in `DATABASE_URL`, then rerun the checker. If the password is unavailable, reset it from the Supabase **Connect** dialog and update any other clients that use the old password. The new password may take a few minutes to work through the pooler. [Supabase password troubleshooting](https://supabase.com/kb/troubleshooting/how-do-i-reset-my-supabase-database-password-oTs5sB)

## Add Supabase MCP to Codex

Run this in PowerShell to register the hosted HTTP server for this project with read-only SQL access:

```powershell
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=ypthbfbhlxhetoyzogsl&read_only=true"
```

If Codex does not prompt you to sign in, run `codex mcp login supabase` and complete the browser authorization. Start a new Codex session and run `/mcp` to confirm that `supabase` is connected. MCP authorization and the checker’s Postgres login are separate verification steps. [Codex MCP docs](https://developers.openai.com/codex/mcp) · [Supabase MCP docs](https://supabase.com/docs/guides/ai-tools/mcp)
